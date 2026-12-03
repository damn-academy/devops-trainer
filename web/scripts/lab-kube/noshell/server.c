/*
 * The only file of the image lab/noshell:1 (course Kubernetes Deep Dive,
 * module 2): an "agent" with no shell around it. It holds the file
 * /var/run/agent.lock open, prints the upstream it was given in $UPSTREAM
 * once a minute and exits on TERM. Built static for i386 with musl:
 *
 *   gcc -static -Os -s -o server.i386 server.c   (on Alpine x86)
 */
#include <fcntl.h>
#include <signal.h>
#include <stdio.h>
#include <stdlib.h>
#include <unistd.h>

static volatile sig_atomic_t done;
static void stop(int s) { (void)s; done = 1; }

int main(void) {
  const char *up = getenv("UPSTREAM");
  struct sigaction sa = {0};
  sa.sa_handler = stop;
  sigaction(SIGTERM, &sa, NULL);
  sigaction(SIGINT, &sa, NULL);
  int fd = open("/var/run/agent.lock", O_RDWR | O_CREAT, 0600);
  if (fd < 0) perror("open /var/run/agent.lock");
  setvbuf(stdout, NULL, _IOLBF, 0);
  printf("agent started, upstream %s\n", up ? up : "(unset)");
  while (!done) {
    for (int i = 0; i < 60 && !done; i++) sleep(1);
    if (!done) printf("agent: sending to %s\n", up ? up : "(unset)");
  }
  printf("agent stopped\n");
  return 0;
}
