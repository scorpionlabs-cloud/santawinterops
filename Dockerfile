# Build-free static site image
FROM nginx:1.27-alpine

# Optional: security hardening (run as nginx user is default on alpine image)
# Copy static content
COPY . /usr/share/nginx/html

# Provide SPA-friendly routing (optional) - keeps it simple
COPY deploy/nginx/default.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
