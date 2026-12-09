# Included by tls.conf in every location of the feedback service. The file
# lives in conf.d but is not a *.conf, so nginx reads it only from there.
proxy_http_version 1.1;
proxy_set_header Host $http_host;
proxy_set_header X-Forwarded-Host $http_host;
proxy_set_header X-Forwarded-Proto https;
proxy_set_header Origin $da_origin;
