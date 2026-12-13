import json, re, sys, pathlib

PATTERNS = [
    (re.compile(r'(postgresql://[^:\s"]+:)[^@\s"]+(@)'), r'\1REDACTED\2'),
    (re.compile(r'(JWT_SECRET=)[0-9a-fA-F]{16,}'), r'\1REDACTED'),
    (re.compile(r'("JWT_SECRET"\s*:\s*")[0-9a-fA-F]{16,}(")'), r'\1REDACTED\2'),
    (re.compile(r'(POSTGRES_PASSWORD=)\S+'), r'\1REDACTED'),
    (re.compile(r'("POSTGRES_PASSWORD"\s*:\s*")[^"]+(")'), r'\1REDACTED\2'),
    (re.compile(r'(Bearer )[A-Za-z0-9._-]{20,}'), r'\1REDACTED'),
    (re.compile(r'(eyJhbGciOi[A-Za-z0-9._-]{10,})'), r'REDACTED_JWT'),
    (re.compile(r'(gho_[A-Za-z0-9]{20,})'), r'REDACTED_GH_TOKEN'),
]

def redact_line(line):
    out = line
    for pat, repl in PATTERNS:
        out = pat.sub(repl, out)
    return out

def process(src, dst):
    bad = 0
    total = 0
    with open(src, 'r', errors='replace') as f, open(dst, 'w') as out:
        for line in f:
            total += 1
            red = redact_line(line)
            try:
                json.loads(red)
            except Exception:
                bad += 1
            out.write(red)
    return total, bad

if __name__ == "__main__":
    src, dst = sys.argv[1], sys.argv[2]
    total, bad = process(src, dst)
    print(f"{src} -> {dst}: {total} lines, {bad} failed to re-parse as JSON after redaction")
