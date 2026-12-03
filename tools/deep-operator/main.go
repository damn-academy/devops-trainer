// The Website operator of module 8 of the course Kubernetes Deep Dive
// («Расширение API и операторы»), written with controller-runtime: the same
// reconcile as the JavaScript operator lab of the course. For every Website
// it keeps a Deployment (owned through ownerReferences, so the garbage
// collector removes it with the Website), a record in the DNS zone (the
// ConfigMap "zone" in the namespace "dns": an object in another namespace
// cannot be owned, so a finalizer removes the record) and the Ready
// condition in status. The lesson deep.m08.lab-go-operator shows this file.
package main

import (
	"context"
	"fmt"
	"os"

	appsv1 "k8s.io/api/apps/v1"
	corev1 "k8s.io/api/core/v1"
	apierrors "k8s.io/apimachinery/pkg/api/errors"
	"k8s.io/apimachinery/pkg/api/meta"
	metav1 "k8s.io/apimachinery/pkg/apis/meta/v1"
	"k8s.io/apimachinery/pkg/apis/meta/v1/unstructured"
	"k8s.io/apimachinery/pkg/runtime"
	"k8s.io/apimachinery/pkg/runtime/schema"
	"k8s.io/apimachinery/pkg/types"
	ctrl "sigs.k8s.io/controller-runtime"
	"sigs.k8s.io/controller-runtime/pkg/client"
	"sigs.k8s.io/controller-runtime/pkg/controller/controllerutil"
	"sigs.k8s.io/controller-runtime/pkg/log/zap"
)

const finalizer = "web.example.com/dns-record"

var websiteGVK = schema.GroupVersionKind{Group: "web.example.com", Version: "v1", Kind: "Website"}

func newWebsite() *unstructured.Unstructured {
	u := &unstructured.Unstructured{}
	u.SetGroupVersionKind(websiteGVK)
	return u
}

type WebsiteReconciler struct{ client.Client }

// Reconcile receives only a key, namespace and name. It reads the whole
// state and brings the world to it, so a second call in a row changes nothing.
func (r *WebsiteReconciler) Reconcile(ctx context.Context, req ctrl.Request) (ctrl.Result, error) {
	log := ctrl.LoggerFrom(ctx)
	site := newWebsite()
	if err := r.Get(ctx, req.NamespacedName, site); err != nil {
		// Gone: the garbage collector removes what it owned.
		return ctrl.Result{}, client.IgnoreNotFound(err)
	}

	// Being deleted: clean up outside the cluster first, then let the object go.
	if !site.GetDeletionTimestamp().IsZero() {
		if controllerutil.ContainsFinalizer(site, finalizer) {
			if err := r.setRecord(ctx, req.NamespacedName, ""); err != nil {
				return ctrl.Result{}, err
			}
			controllerutil.RemoveFinalizer(site, finalizer)
			if err := r.Update(ctx, site); err != nil {
				return ctrl.Result{}, err
			}
			log.Info("dns record removed, finalizer released")
		}
		return ctrl.Result{}, nil
	}
	if controllerutil.AddFinalizer(site, finalizer) {
		if err := r.Update(ctx, site); err != nil {
			return ctrl.Result{}, err
		}
	}

	image, _, _ := unstructured.NestedString(site.Object, "spec", "image")
	replicas, found, _ := unstructured.NestedInt64(site.Object, "spec", "replicas")
	if !found {
		replicas = 1
	}
	domain, _, _ := unstructured.NestedString(site.Object, "spec", "domain")
	if domain == "" {
		domain = fmt.Sprintf("%s.%s.example.com", req.Name, req.Namespace)
	}

	n := int32(replicas)
	dep := &appsv1.Deployment{ObjectMeta: metav1.ObjectMeta{Name: req.Name, Namespace: req.Namespace}}
	op, err := controllerutil.CreateOrUpdate(ctx, r.Client, dep, func() error {
		labels := map[string]string{"web.example.com/site": req.Name}
		dep.Spec.Replicas = &n
		dep.Spec.Selector = &metav1.LabelSelector{MatchLabels: labels}
		dep.Spec.Template.Labels = labels
		dep.Spec.Template.Spec.Containers = []corev1.Container{{Name: "web", Image: image}}
		return controllerutil.SetControllerReference(site, dep, r.Scheme())
	})
	if err != nil {
		return ctrl.Result{}, err
	}
	if op != controllerutil.OperationResultNone {
		log.Info("deployment", "operation", op)
	}
	if err := r.setRecord(ctx, req.NamespacedName, domain); err != nil {
		return ctrl.Result{}, err
	}
	return ctrl.Result{}, r.report(ctx, site, dep, n)
}

// report writes the Ready condition for the generation the operator has seen.
func (r *WebsiteReconciler) report(ctx context.Context, site *unstructured.Unstructured, dep *appsv1.Deployment, want int32) error {
	cond := metav1.Condition{
		Type: "Ready", Status: metav1.ConditionFalse, Reason: "Progressing",
		Message:            fmt.Sprintf("%d of %d replicas are ready", dep.Status.ReadyReplicas, want),
		ObservedGeneration: site.GetGeneration(),
	}
	if dep.Status.ReadyReplicas == want {
		cond.Status, cond.Reason, cond.Message = metav1.ConditionTrue, "Available", "all replicas are ready"
	}
	var conds []metav1.Condition
	raw, _, _ := unstructured.NestedSlice(site.Object, "status", "conditions")
	for _, x := range raw {
		var c metav1.Condition
		if m, ok := x.(map[string]interface{}); ok && runtime.DefaultUnstructuredConverter.FromUnstructured(m, &c) == nil {
			conds = append(conds, c)
		}
	}
	changed := meta.SetStatusCondition(&conds, cond)
	if og, _, _ := unstructured.NestedInt64(site.Object, "status", "observedGeneration"); og != site.GetGeneration() {
		changed = true
	}
	if !changed {
		return nil // nothing new: no write, no new event, no endless loop
	}
	out := make([]interface{}, 0, len(conds))
	for i := range conds {
		m, err := runtime.DefaultUnstructuredConverter.ToUnstructured(&conds[i])
		if err != nil {
			return err
		}
		out = append(out, m)
	}
	_ = unstructured.SetNestedSlice(site.Object, out, "status", "conditions")
	_ = unstructured.SetNestedField(site.Object, site.GetGeneration(), "status", "observedGeneration")
	return r.Status().Update(ctx, site)
}

// setRecord writes the record of a site into the DNS zone, the ConfigMap
// "zone" in the namespace "dns", or removes it when domain is empty.
func (r *WebsiteReconciler) setRecord(ctx context.Context, site types.NamespacedName, domain string) error {
	key := site.Namespace + "." + site.Name
	zone := &corev1.ConfigMap{}
	err := r.Get(ctx, types.NamespacedName{Namespace: "dns", Name: "zone"}, zone)
	if apierrors.IsNotFound(err) {
		if domain == "" {
			return nil
		}
		zone = &corev1.ConfigMap{ObjectMeta: metav1.ObjectMeta{Namespace: "dns", Name: "zone"}, Data: map[string]string{key: domain}}
		return r.Create(ctx, zone)
	}
	if err != nil {
		return err
	}
	if zone.Data == nil {
		zone.Data = map[string]string{}
	}
	if domain == "" {
		if _, ok := zone.Data[key]; !ok {
			return nil
		}
		delete(zone.Data, key)
	} else {
		if zone.Data[key] == domain {
			return nil
		}
		zone.Data[key] = domain
	}
	return r.Update(ctx, zone)
}

func main() {
	ctrl.SetLogger(zap.New())
	mgr, err := ctrl.NewManager(ctrl.GetConfigOrDie(), ctrl.Options{})
	if err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
	err = ctrl.NewControllerManagedBy(mgr).
		For(newWebsite()).          // a Website changed: its own key goes into the queue
		Owns(&appsv1.Deployment{}). // an owned Deployment changed: the owner's key goes into the queue
		Complete(&WebsiteReconciler{Client: mgr.GetClient()})
	if err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
	if err := mgr.Start(ctrl.SetupSignalHandler()); err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
}
