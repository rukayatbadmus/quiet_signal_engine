import requests

url = "https://hook.eu1.make.com/2amcrwbijf80bilv2e3tptnub0csru4k"
data = {"key":"umm-hafsoh-bint-bashir=88", 
        "type":"page_view",
        "page": "index .html",
        "source": "direct",
        "visit_number": 1,
        "ts": "2026-12-23T12:00:00Z",
        "anon_id": "test-123"
}


r = requests.post(url, data=data)
print(r.status_code, r.text)