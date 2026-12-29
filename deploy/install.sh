#!/bin/sh
# Sets up a Debian server. Run as root from this folder; safe to run again after changes.
set -eu
apt-get install -y -q --no-install-recommends nginx git ca-certificates
id nfs-site >/dev/null 2>&1 || useradd --system --home-dir /var/lib/nfs-site --shell /usr/sbin/nologin nfs-site
install -m 755 pull-site.sh /usr/local/bin/pull-site
install -m 644 nfs-site.service nfs-site.timer /etc/systemd/system/
install -m 644 nginx.conf /etc/nginx/sites-available/nfs-site
ln -sf /etc/nginx/sites-available/nfs-site /etc/nginx/sites-enabled/nfs-site
rm -f /etc/nginx/sites-enabled/default
nginx -t
systemctl daemon-reload
systemctl enable -q nginx nfs-site.timer
systemctl reload-or-restart nginx
systemctl restart nfs-site.timer
systemctl start nfs-site.service
