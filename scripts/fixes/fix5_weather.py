import pathlib, re, shutil
# 1) تشخیص منبع فعلی خطا
print('==== WP weather code ====')
for p in pathlib.Path('apps/wordpress').rglob('*.php'):
    t = p.read_text(encoding='utf-8', errors='ignore')
    if 'weather' in t.lower():
        for i, line in enumerate(t.splitlines(), 1):
            if re.search(r'weather|openweathermap|weatherapi|appid|visualcrossing', line, re.I):
                print(f'{p}:{i}: {line.strip()[:160]}')
