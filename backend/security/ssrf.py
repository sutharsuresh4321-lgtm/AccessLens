import socket
import ipaddress
from urllib.parse import urlparse
from typing import Tuple, Optional

BLOCKED_IP_NETWORKS = [
    ipaddress.ip_network("0.0.0.0/8"),
    ipaddress.ip_network("10.0.0.0/8"),
    ipaddress.ip_network("100.64.0.0/10"),
    ipaddress.ip_network("127.0.0.0/8"),
    ipaddress.ip_network("169.254.0.0/16"),   # Link-local & Cloud Metadata (AWS, Azure, GCP, OpenStack)
    ipaddress.ip_network("172.16.0.0/12"),
    ipaddress.ip_network("192.0.0.0/24"),
    ipaddress.ip_network("192.0.2.0/24"),
    ipaddress.ip_network("192.88.99.0/24"),
    ipaddress.ip_network("192.168.0.0/16"),
    ipaddress.ip_network("198.18.0.0/15"),
    ipaddress.ip_network("198.51.100.0/24"),
    ipaddress.ip_network("203.0.113.0/24"),
    ipaddress.ip_network("224.0.0.0/4"),     # Multicast
    ipaddress.ip_network("240.0.0.0/4"),     # Reserved
    ipaddress.ip_network("255.255.255.255/32"),
    # IPv6 ranges
    ipaddress.ip_network("::/128"),
    ipaddress.ip_network("::1/128"),          # Loopback
    ipaddress.ip_network("::ffff:0:0/96"),    # IPv4-mapped
    ipaddress.ip_network("100::/64"),
    ipaddress.ip_network("2001::/23"),
    ipaddress.ip_network("2001:db8::/32"),
    ipaddress.ip_network("fc00::/7"),         # Unique local
    ipaddress.ip_network("fe80::/10"),        # Link-local
    ipaddress.ip_network("ff00::/8"),         # Multicast
]

BLOCKED_HOSTNAMES = {
    "localhost",
    "metadata.google.internal",
    "169.254.169.254",
    "instance-data",
}

class SecurityError(Exception):
    def __init__(self, code: str, message: str):
        self.code = code
        self.message = message
        super().__init__(message)

def is_ip_blocked(ip_addr: ipaddress.IPv4Address | ipaddress.IPv6Address) -> bool:
    if ip_addr.is_loopback or ip_addr.is_private or ip_addr.is_link_local or ip_addr.is_multicast or ip_addr.is_reserved:
        return True
    for net in BLOCKED_IP_NETWORKS:
        if ip_addr in net:
            return True
    return False

def validate_url_security(url: str, allow_test_fixtures: bool = False) -> Tuple[bool, Optional[str]]:
    """
    Validates URL syntax and ensures it does not resolve to local/internal/SSRF destinations.
    Strictly accepts http and https schemes.
    """
    if not url or not isinstance(url, str):
        return False, "URL must be a non-empty string"
        
    url = url.strip()
    parsed = urlparse(url)
    
    # 1. Scheme check
    if parsed.scheme.lower() not in ("http", "https"):
        return False, f"Unsupported scheme '{parsed.scheme}'. Only HTTP and HTTPS are permitted."
        
    # 2. Host check
    hostname = parsed.hostname
    if not hostname:
        return False, "URL must include a valid hostname"
        
    hostname_lower = hostname.lower()
    
    # 3. Reject credentials / userinfo
    if parsed.username or parsed.password:
        return False, "URLs containing userinfo or embedded credentials are not permitted"

    # Allow local test fixture testing only when explicitly enabled
    if allow_test_fixtures and (hostname_lower in ("127.0.0.1", "localhost") or hostname_lower.endswith(".test")):
        return True, None

    # 4. Check banned hostnames
    if hostname_lower in BLOCKED_HOSTNAMES:
        return False, f"Access to host '{hostname}' is blocked by security policy"

    # 5. Resolve DNS and check all resulting IP addresses
    port = parsed.port or (443 if parsed.scheme.lower() == "https" else 80)
    try:
        addr_info = socket.getaddrinfo(hostname, port, type=socket.SOCK_STREAM)
    except socket.gaierror as e:
        return False, f"Hostname '{hostname}' could not be resolved: {str(e)}"
    except Exception as e:
        return False, f"Network lookup error for '{hostname}': {str(e)}"
        
    if not addr_info:
        return False, f"No IP addresses resolved for hostname '{hostname}'"

    for entry in addr_info:
        sockaddr = entry[4]
        ip_str = sockaddr[0]
        try:
            ip_obj = ipaddress.ip_address(ip_str)
            if is_ip_blocked(ip_obj):
                return False, f"Destination IP {ip_str} is in a restricted/private network range (SSRF protection)"
        except ValueError:
            return False, f"Invalid resolved IP address: {ip_str}"

    return True, None
