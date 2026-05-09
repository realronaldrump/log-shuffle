# Log Shuffler Deployment

- Service: `log-shuffler.service` user systemd unit
- Port: `4174`
- URL: `http://100.96.182.111:4174/`
- Working directory: `/home/davis/log-shuffler`
- Env file: `/home/davis/.config/log-shuffler/log-shuffler.env`

## Commands

```sh
ssh 100.96.182.111 'systemctl --user status log-shuffler.service'
ssh 100.96.182.111 'systemctl --user restart log-shuffler.service'
ssh 100.96.182.111 'journalctl --user -u log-shuffler.service -f'
```

The app is a static HTML/CSS/JS site served by Python's built-in static file server under systemd. It uses the user systemd manager because the mini PC SSH session does not have passwordless sudo for installing a root-level service under `/etc/systemd/system`. Linger is enabled for `davis`, so the service starts at boot without an interactive login. Tailscale Serve is not configured for this app because the mini PC already uses its root Tailscale Serve route for Drive Web.
