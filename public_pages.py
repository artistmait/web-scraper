import socket
from ipaddress import ip_address
from time import monotonic

import httpx
from fastapi import HTTPException


def fetch_public_html(address):
    url = httpx.URL(str(address))
    deadline = monotonic() + 12
    try:
        with httpx.Client(
            trust_env=False,
            follow_redirects=False,
            limits=httpx.Limits(max_keepalive_connections=0),
        ) as client:
            for _ in range(4):
                port = 443 if url.scheme == "https" else 80
                if url.scheme not in ("http", "https") or url.port not in (None, port) or url.userinfo:
                    raise HTTPException(400, "Enter a public HTTP or HTTPS webpage URL.")

                addresses = socket.getaddrinfo(url.raw_host.decode(), port, type=socket.SOCK_STREAM)
                ips = sorted((ip_address(record[4][0]) for record in addresses), key=lambda ip: ip.version)
                if not ips or any(not ip.is_global or ip.is_multicast for ip in ips):
                    raise HTTPException(400, "Only public webpage addresses are supported.")

                remaining = deadline - monotonic()
                if remaining <= 0:
                    raise HTTPException(504, "The webpage took too long to load.")

                # Connect to the checked address while preserving TLS hostname validation.
                with client.stream(
                    "GET", url.copy_with(host=str(ips[0])),
                    headers={"Host": url.netloc.decode(), "Accept-Encoding": "identity"},
                    extensions={"sni_hostname": url.raw_host.decode()},
                    timeout=remaining,
                ) as response:
                    if response.is_redirect and "location" in response.headers:
                        url = url.join(response.headers["location"])
                        continue
                    if not response.is_success:
                        raise HTTPException(422, "The website could not be read. Try another URL.")
                    if response.headers.get("content-type", "").split(";")[0].strip().lower() not in (
                        "text/html", "application/xhtml+xml"
                    ):
                        raise HTTPException(422, "The URL did not return an HTML webpage.")

                    html = bytearray()
                    for chunk in response.iter_bytes(16_384):
                        if monotonic() >= deadline:
                            raise HTTPException(504, "The webpage took too long to load.")
                        html.extend(chunk)
                        if len(html) > 1_000_000:
                            raise HTTPException(422, "The webpage is too large to summarize.")
                    return bytes(html)
    except httpx.TimeoutException as exc:
        raise HTTPException(504, "The webpage took too long to load.") from exc
    except (OSError, httpx.HTTPError, httpx.InvalidURL) as exc:
        raise HTTPException(422, "The website could not be reached. Check the URL and try again.") from exc

    raise HTTPException(422, "The webpage redirected too many times.")
