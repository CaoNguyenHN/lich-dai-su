#!/usr/bin/env python3
"""Đóng dấu phiên bản cho PWA Ngọc Hạp Thông Thư.

Cách dùng (chạy trong thư mục gốc của ứng dụng hoặc bất kỳ đâu):
    python3 cong-cu/tang-phien-ban.py            # giữ số phiên bản, chỉ cập nhật mã băm nội dung
    python3 cong-cu/tang-phien-ban.py 1.2.1      # đặt số phiên bản mới + cập nhật mã băm

Công cụ đọc danh sách tệp APP_SHELL trong service-worker.js, tính mã băm nội dung
(trừ version.js) rồi ghi vào version.js. Chỉ cần mã băm đổi là service-worker.js
đổi theo -> thiết bị của người dùng sẽ phát hiện và tải bản mới.
Thư mục cong-cu/ KHÔNG cần upload lên hosting.
"""
import hashlib, pathlib, re, sys

root = pathlib.Path(__file__).resolve().parent.parent
sw = (root / 'service-worker.js').read_text(encoding='utf-8')
version_file = root / 'version.js'
text = version_file.read_text(encoding='utf-8')

shell = re.search(r'APP_SHELL\s*=\s*\[(.*?)\];', sw, re.S).group(1)
files = [f for f in re.findall(r"'\./([^']*)'", shell) if f not in ('', 'version.js')]
files = sorted(set(files + ['service-worker.js']))

h = hashlib.sha256()
for name in files:
    h.update(name.encode('utf-8'))
    h.update((root / name).read_bytes())
build = h.hexdigest()[:8]

if len(sys.argv) > 1:
    new_version = sys.argv[1].strip()
    if not re.fullmatch(r'\d+(\.\d+){1,3}', new_version):
        sys.exit('Số phiên bản không hợp lệ (ví dụ: 1.2.1)')
    text = re.sub(r"(self\.APP_VERSION\s*=\s*')[^']*(')", r"\g<1>%s\g<2>" % new_version, text)
text = re.sub(r"(self\.APP_BUILD\s*=\s*')[^']*(')", r"\g<1>%s\g<2>" % build, text)
version_file.write_text(text, encoding='utf-8')

ver = re.search(r"APP_VERSION\s*=\s*'([^']*)'", text).group(1)
print('Phiên bản: %s | Mã băm: %s | %d tệp được tính' % (ver, build, len(files)))
