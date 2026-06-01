#!/bin/bash
set -e

DOMAIN="report.bengalurupothole.online"
EMAIL="chirag.jaiswal@hyperface.co"

CERT_PATH="/etc/letsencrypt/live/$DOMAIN"

echo "### Checking for existing certificate ..."
if docker compose run --rm --entrypoint "test -f $CERT_PATH/fullchain.pem" certbot 2>/dev/null; then
    echo "Certificate already exists. Run 'docker compose run --rm certbot renew' to renew."
    exit 0
fi

echo "### Creating temporary self-signed certificate so nginx can start ..."
docker compose run --rm --entrypoint "sh -c '
    mkdir -p $CERT_PATH &&
    openssl req -x509 -nodes -newkey rsa:2048 -days 1 \
        -keyout $CERT_PATH/privkey.pem \
        -out $CERT_PATH/fullchain.pem \
        -subj \"/CN=localhost\"
'" certbot

echo "### Starting nginx ..."
docker compose up -d frontend

echo "### Waiting for nginx to be ready ..."
sleep 5

echo "### Requesting Let's Encrypt certificate ..."
docker compose run --rm --entrypoint "sh -c '
    rm -rf $CERT_PATH &&
    certbot certonly --webroot \
        -w /var/www/certbot \
        -d $DOMAIN \
        --email $EMAIL \
        --rsa-key-size 4096 \
        --agree-tos \
        --non-interactive
'" certbot

echo "### Reloading nginx with real certificate ..."
docker compose exec frontend nginx -s reload

echo "### Done. HTTPS is live at https://$DOMAIN"
