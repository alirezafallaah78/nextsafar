import pathlib, re, shutil, difflib
f = pathlib.Path('apps/web/src/components/home/SearchWidget.tsx')
s = f.read_text(encoding='utf-8'); orig = s
PRIORITY = ['پرواز','هتل','تور','ویزا','مقصد گردشگری','مقاصد','راهنمای سفر','راهنما','فرودگاه','رستوران','بیمارستان']
def prio(item):
    for i, lab in enumerate(PRIORITY):
        if lab in item: return i
    return 99
def split_top(seg):
    items, depth, cur, quote = [], 0, '', None
    for ch in seg:
        if quote:
            cur += ch
            if ch == quote: quote = None
            continue
        if ch in '"\'`': quote = ch; cur += ch; continue
        if ch in '{[(': depth += 1
        if ch in '}])': depth -= 1
        if ch == ',' and depth == 0: items.append(cur); cur = ''
        else: cur += ch
    if cur.strip(): items.append(cur)
    return items
def reorder_arrays(text):
    out, i = '', 0
    while i < len(text):
        if text[i] == '[':
            depth, j, quote = 1, i+1, None
            while j < len(text) and depth:
                ch = text[j]
                if quote:
                    if ch == quote: quote = None
                elif ch in '"\'`': quote = ch
                elif ch == '[': depth += 1
                elif ch == ']': depth -= 1
                j += 1
            seg = text[i+1:j-1]
            hits = sum(1 for lab in PRIORITY if lab in seg)
            if hits >= 3 and '{' in seg:
                items = split_top(seg)
                labeled = [it for it in items if any(l in it for l in PRIORITY)]
                if len(labeled) >= 3:
                    items_sorted = sorted(items, key=lambda it: prio(it) if any(l in it for l in PRIORITY) else 98)
                    seg = ','.join(items_sorted)
            out += '[' + reorder_arrays(seg) + ']'
            i = j
        else:
            out += text[i]; i += 1
    return out
s = reorder_arrays(s)
# فقط لیبل تب مقاصد را عوض کن (نه همه متن‌ها)
s = re.sub(r'(label\s*:\s*["\'])مقاصد(["\'])', r'\1مقصد گردشگری\2', s)
if s != orig:
    shutil.copy(f, str(f)+'.bak-fix')
    f.write_text(s, encoding='utf-8')
    print(''.join(difflib.unified_diff(orig.splitlines(True), s.splitlines(True), str(f), str(f)))[:4000])
    print('✅ tabs reordered')
else:
    print('⚠️ tab arrays not matched → SearchWidget.tsx در audit-report.txt را بفرست')
