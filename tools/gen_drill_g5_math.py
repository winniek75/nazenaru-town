import random, math, csv, json
from fractions import Fraction as F
from decimal import Decimal as D

random.seed(20261213)
R = random.randint
C = random.choice


def d(x):
    x = F(x)
    den = x.denominator
    for p in (2, 5):
        while den % p == 0:
            den //= p
    assert den == 1, x
    return format((D(x.numerator) / D(x.denominator)).normalize(), 'f')


def fr(x):
    x = F(x)
    if x.denominator == 1:
        return str(x.numerator)
    s = f"{x.numerator}/{x.denominator}"
    if x.numerator > x.denominator:
        w, r = divmod(x.numerator, x.denominator)
        s += f"(帯分数なら{w}と{r}/{x.denominator})"
    return s


def u1():
    t = C('abc')
    if t == 'a':
        n = F(R(101, 9999), C([10, 100, 1000])); k = C([10, 100, 1000])
        return 'u1a', 1, f"{d(n)}を{k}倍した数は?", d(n * k), (d(n), k)
    if t == 'b':
        n = F(R(101, 9999), C([1, 10, 100])); k = C([10, 100, 1000])
        return 'u1b', 1, f"{d(n)}の1/{k}の数は?", d(n / k), (d(n), k)
    n = F(R(11, 9999), 1000)
    return 'u1c', 2, f"{d(n)}は、0.001を何個集めた数?", str(int(n * 1000)), (d(n),)


def u2():
    t = C('aabcd')
    if t == 'a':
        a, b, c = R(2, 12), R(2, 12), R(2, 12)
        return 'u2a', 1, f"たて{a}cm、横{b}cm、高さ{c}cmの直方体の体積は何cm³?", str(a * b * c), (a, b, c)
    if t == 'b':
        a = R(2, 15)
        return 'u2b', 1, f"1辺が{a}cmの立方体の体積は何cm³?", str(a ** 3), (a,)
    if t == 'c':
        k = R(2, 20); m = C(['L', 'm3', 'cm3'])
        if m == 'L':
            return 'u2c', 2, f"{k}Lは何cm³?", str(k * 1000), (k, m)
        if m == 'm3':
            k = R(2, 9)
            return 'u2c', 2, f"{k}m³は何cm³?", str(k * 1000000), (k, m)
        return 'u2c', 2, f"{k * 1000}cm³は何L?", str(k), (k, m)
    a, b, c = R(1, 6) * 10, R(1, 6) * 10, R(1, 6) * 10
    return 'u2d', 3, f"内のりが、たて{a}cm、横{b}cm、深さ{c}cmの水そうには、水が何L入る?", d(F(a * b * c, 1000)), (a, b, c)


def u3():
    t = C('abc')
    if t == 'a':
        a, k = R(3, 15) * 10, R(2, 9)
        return 'u3a', 1, f"1mのねだんが{a}円のリボンを{k}m買います。代金は何円?", str(a * k), (a, k)
    if t == 'b':
        r, x1, x2 = R(2, 9), R(2, 5), R(6, 12)
        return 'u3b', 2, f"○は□に比例します。□が{x1}のとき○は{r * x1}です。□が{x2}のとき○は?", str(r * x2), (r, x1, x2)
    r, x = R(2, 9), R(3, 12)
    return 'u3c', 3, f"○は□に比例し、□が1のとき○は{r}です。○が{r * x}になるのは、□がいくつのとき?", str(x), (r, x)


def u4():
    t = C('aabc')
    if t == 'a':
        a, b = F(R(11, 99), 10), F(R(11, 99), 10)
        return 'u4a', 1, f"{d(a)}×{d(b)}=?", d(a * b), (d(a), d(b))
    if t == 'b':
        a, b = F(R(101, 999), 100), F(R(2, 9), 10)
        return 'u4b', 2, f"{d(a)}×{d(b)}=?", d(a * b), (d(a), d(b))
    a, b = F(R(11, 49), 10), F(R(11, 99), 10)
    return 'u4c', 3, f"1mの重さが{d(a)}kgの鉄のぼうがあります。このぼう{d(b)}mの重さは何kg?", d(a * b), (d(a), d(b))


def u5():
    t = C('aabc')
    if t == 'a':
        q, dv = F(R(2, 99), 10), F(R(2, 99), 10)
        return 'u5a', 1, f"{d(q * dv)}÷{d(dv)}=?", d(q), (d(q * dv), d(dv))
    dv = F(R(11, 99), 10); qn = R(2, 9); r = F(R(1, int(dv * 10) - 1), 10)
    tot = qn * dv + r
    if t == 'b':
        return 'u5b', 2, f"{d(tot)}÷{d(dv)} の商を整数で求め、あまりも出しましょう。", f"{qn}あまり{d(r)}", (d(tot), d(dv))
    return 'u5c', 3, f"{d(tot)}Lのジュースを{d(dv)}Lずつびんに分けます。何本できて、何Lあまる?", f"{qn}本できて{d(r)}Lあまる", (d(tot), d(dv))


def u6():
    ab, bc, ca = random.sample(range(3, 15), 3)
    A = R(30, 80); B = R(30, 180 - A - 20); Cc = 180 - A - B
    ask = C(['DE', 'EF', 'FD', 'D', 'E', 'F'])
    base = f"三角形ABCと三角形DEFは合同で、AとD、BとE、CとFが対応します。AB={ab}cm、BC={bc}cm、CA={ca}cm、角A={A}度、角B={B}度です。"
    if len(ask) == 2:
        ans = {'DE': ab, 'EF': bc, 'FD': ca}[ask]
        return 'u6', 1, base + f"辺{ask}は何cm?", str(ans), (ab, bc, ca, A, B, ask)
    ans = {'D': A, 'E': B, 'F': Cc}[ask]
    return 'u6', 3 if ask == 'F' else 1, base + f"角{ask}は何度?", str(ans), (ab, bc, ca, A, B, ask)


def u7():
    t = C('aabccd')
    if t == 'a':
        a = R(20, 100); b = R(20, 150 - a)
        return 'u7a', 1, f"三角形の2つの角が{a}度と{b}度です。残りの角は何度?", str(180 - a - b), (a, b)
    if t == 'b':
        a = R(10, 80) * 2
        return 'u7b', 2, f"二等辺三角形で、等しい2辺にはさまれた角が{a}度です。残りの角の1つは何度?", str((180 - a) // 2), (a,)
    if t == 'c':
        a, b = R(60, 120), R(60, 120); c = R(40, 330 - a - b)
        return 'u7c', 2, f"四角形の3つの角が{a}度、{b}度、{c}度です。残りの角は何度?", str(360 - a - b - c), (a, b, c)
    n = R(5, 10)
    return 'u7d', 3, f"{n}角形の角の大きさの和は何度?", str((n - 2) * 180), (n,)


def u8():
    t = C('aabbcd')
    if t == 'a':
        a, b = random.sample(range(2, 16), 2)
        return 'u8a', 2, f"{a}と{b}の最小公倍数は?", str(a * b // math.gcd(a, b)), (a, b)
    if t == 'b':
        g = R(2, 9); a, b = g * R(2, 9), g * R(2, 9)
        if a == b: b += g
        return 'u8b', 2, f"{a}と{b}の最大公約数は?", str(math.gcd(a, b)), (a, b)
    if t == 'c':
        n, k = R(3, 10) * 10, R(3, 9)
        return 'u8c', 3, f"1から{n}までの整数のうち、{k}の倍数は何個?", str(n // k), (n, k)
    a, b = R(11, 99), R(11, 99)
    return 'u8d', 1, f"{a}+{b}の答えは、偶数?奇数?", '偶数' if (a + b) % 2 == 0 else '奇数', (a, b)


def u9():
    t = C('abc')
    if t == 'a':
        b = R(3, 12); a = R(1, b - 1)
        return 'u9a', 1, f"{a}÷{b}の商を分数で表すと?(約分できるときは約分)", fr(F(a, b)), (a, b)
    if t == 'b':
        b = C([2, 4, 5, 8, 10, 20, 25]); a = R(1, b - 1)
        return 'u9b', 2, f"{a}/{b}を小数で表すと?", d(F(a, b)), (a, b)
    n = F(R(1, 99), 100)
    return 'u9c', 2, f"{d(n)}を分数で表すと?(約分できるときは約分)", fr(n), (d(n),)


def u10():
    t = C('ab')
    if t == 'a':
        g = R(2, 9); b = R(3, 9); a = R(1, b - 1)
        return 'u10a', 1, f"{a * g}/{b * g}を約分すると?", fr(F(a, b)), (a * g, b * g)
    b, dd = random.sample(range(2, 13), 2); a, c = R(1, b - 1), R(1, dd - 1)
    while math.gcd(a, b) != 1: a = R(1, b - 1)
    while math.gcd(c, dd) != 1: c = R(1, dd - 1)
    L = b * dd // math.gcd(b, dd)
    return 'u10b', 2, f"{a}/{b}と{c}/{dd}を、いちばん小さい分母で通分すると?", f"{a * L // b}/{L}と{c * L // dd}/{L}", (a, b, c, dd)


def u11():
    b, dd = random.sample(range(2, 13), 2); a, c = R(1, b - 1), R(1, dd - 1)
    x, y = F(a, b), F(c, dd)
    if C('ab') == 'a':
        return 'u11a', 2, f"{a}/{b}+{c}/{dd}=?(約分できるときは約分)", fr(x + y), (a, b, c, dd)
    if x < y:
        a, b, c, dd = c, dd, a, b; x, y = y, x
    if x == y:
        return None
    return 'u11b', 3, f"{a}/{b}-{c}/{dd}=?(約分できるときは約分)", fr(x - y), (a, b, c, dd)


def u12():
    t = C('aabc')
    if t == 'a':
        n = C([4, 5]); xs = [R(60, 100) for _ in range(n)]
        return 'u12a', 1, f"{'点、'.join(map(str, xs))}点の平均は何点?", d(F(sum(xs), n)), tuple(xs)
    if t == 'b':
        m, n = F(R(120, 400), 10), R(4, 12)
        return 'u12b', 2, f"たまご1個の重さの平均は{d(m)}gです。{n}個では何gになると考えられる?", d(m * n), (d(m), n)
    m = R(70, 90); xs = [R(60, 100) for _ in range(4)]
    last = m * 5 - sum(xs)
    if not 0 <= last <= 100:
        return None
    return 'u12c', 3, f"テスト5回の平均を{m}点にしたい。4回目までは{'点、'.join(map(str, xs))}点でした。5回目は何点とればいい?", str(last), (m,) + tuple(xs)


def u13():
    t = C('abc')
    if t == 'a':
        a, dn = R(2, 30), R(5, 90) * 10
        return 'u13a', 2, f"面積が{a}km²で、人口が{a * dn}人の町があります。1km²あたりの人口(人口密度)は何人?", str(dn), (a, a * dn)
    if t == 'b':
        b, u = R(2, 9), R(4, 25) * 10
        return 'u13b', 1, f"{b}mで{b * u}円のリボンがあります。1mあたり何円?", str(u), (b, b * u)
    l, k = R(10, 40), R(8, 25)
    return 'u13c', 2, f"ガソリン{l}Lで{l * k}km走る車があります。1Lあたり何km走る?", str(k), (l, l * k)


def u14():
    t = C('abcd')
    if t == 'a':
        v, h = R(3, 12) * 10, R(2, 6)
        return 'u14a', 1, f"{h}時間で{v * h}km進む車の速さは、時速何km?", str(v), (v * h, h)
    if t == 'b':
        v, h = R(3, 90), R(2, 9)
        return 'u14b', 1, f"時速{v}kmで{h}時間進むと、何km進む?", str(v * h), (v, h)
    if t == 'c':
        v, m = R(5, 30) * 10, R(3, 20)
        return 'u14c', 2, f"分速{v}mで{v * m}mの道のりを進むと、何分かかる?", str(m), (v, v * m)
    v = R(1, 20) * 6
    return 'u14d', 3, f"時速{v}kmは、分速何m?", str(v * 1000 // 60), (v,)


def u15():
    t = C('abcd')
    if t == 'a':
        b, h = R(3, 20), R(3, 20)
        return 'u15a', 1, f"底辺が{b}cm、高さが{h}cmの三角形の面積は何cm²?", d(F(b * h, 2)), (b, h)
    if t == 'b':
        b, h = R(3, 20), R(3, 20)
        return 'u15b', 1, f"底辺が{b}cm、高さが{h}cmの平行四辺形の面積は何cm²?", str(b * h), (b, h)
    if t == 'c':
        a, b, h = R(2, 12), R(13, 20), R(2, 12)
        return 'u15c', 3, f"上底が{a}cm、下底が{b}cm、高さが{h}cmの台形の面積は何cm²?", d(F((a + b) * h, 2)), (a, b, h)
    p, q = R(4, 20), R(4, 20)
    return 'u15d', 2, f"2本の対角線の長さが{p}cmと{q}cmのひし形の面積は何cm²?", d(F(p * q, 2)), (p, q)


def u16():
    t = C('abcde')
    if t == 'a':
        a = C([20, 25, 40, 50, 80, 200]); pc = R(1, 19) * 5
        if (a * pc) % 100: return None
        return 'u16a', 2, f"{a}人のうち{a * pc // 100}人が女の子です。女の子の割合は何%?", str(pc), (a, a * pc // 100)
    if t == 'b':
        a, pc = R(2, 50) * 20, R(1, 19) * 5
        return 'u16b', 1, f"{a}円の{pc}%は何円?", d(F(a * pc, 100)), (a, pc)
    if t == 'c':
        a, pc = R(2, 40) * 20, C([10, 20, 25, 40, 50, 60, 75, 80])
        return 'u16c', 3, f"ある数の{pc}%が{d(F(a * pc, 100))}です。ある数は?", str(a), (d(F(a * pc, 100)), pc)
    if t == 'd':
        n = F(R(1, 150), 100)
        return 'u16d', 1, f"割合を表す小数{d(n)}を、百分率で表すと何%?", d(n * 100), (d(n),)
    a, pc = R(2, 50) * 100, R(1, 9) * 5
    return 'u16e', 2, f"定価{a}円の品物を{pc}%引きで買うと、代金は何円?", d(F(a * (100 - pc), 100)), (a, pc)


def u17():
    t = C('abc')
    if t == 'a':
        T, pc = R(1, 10) * 100, R(1, 12) * 5
        return 'u17a', 1, f"{T}人に好きな給食を聞いて帯グラフにしました。カレーは全体の{pc}%です。カレーと答えたのは何人?", str(T * pc // 100), (T, pc)
    if t == 'b':
        a, b = R(4, 10) * 5, R(2, 6) * 5
        return 'u17b', 2, f"円グラフで、Aが{a}%、Bが{b}%、残りはぜんぶCです。Cは何%?", str(100 - a - b), (a, b)
    T, pc = R(1, 10) * 100, C([10, 20, 25, 40, 50])
    return 'u17c', 3, f"帯グラフで、野球と答えた{T * pc // 100}人が全体の{pc}%にあたります。全体は何人?", str(T), (T * pc // 100, pc)


def u18():
    t = C('abcd')
    if t == 'a':
        x = R(2, 30)
        return 'u18a', 1, f"直径{x}cmの円の円周は何cm?(円周率は3.14)", d(F(x * 314, 100)), (x,)
    if t == 'b':
        x = R(2, 20)
        return 'u18b', 2, f"半径{x}cmの円の円周は何cm?(円周率は3.14)", d(F(2 * x * 314, 100)), (x,)
    if t == 'c':
        x = R(2, 30)
        return 'u18c', 3, f"円周が{d(F(x * 314, 100))}cmの円の直径は何cm?(円周率は3.14)", str(x), (d(F(x * 314, 100)),)
    n = C([3, 4, 5, 6, 8, 9, 10, 12])
    return 'u18d', 2, f"円の中心のまわりの角を{n}等分して正{n}角形をかきます。1つ分の角は何度?", str(360 // n), (n,)


def u19():
    if C('aab') == 'a':
        n = R(3, 8); w = C(['面', '頂点', '辺'])
        ans = {'面': n + 2, '頂点': 2 * n, '辺': 3 * n}[w]
        return 'u19a', 2, f"{n}角柱の{w}の数は?", str(ans), (n, w)
    x = R(2, 20)
    return 'u19b', 3, f"底面の直径が{x}cmの円柱の展開図で、側面の長方形の横の長さ(底面のまわりと同じ長さ)は何cm?(円周率は3.14)", d(F(x * 314, 100)), (x,)


def u20():
    a, b, k = R(2, 12) * 10, R(1, 9) * 10, R(2, 12)
    if C('ab') == 'a':
        return 'u20a', 1, f"1個{a}円のおかしを□個買い、{b}円の箱に入れます。代金を○円とすると ○=□×{a}+{b} です。□が{k}のとき、○は?", str(a * k + b), (a, b, k)
    return 'u20b', 3, f"1個{a}円のおかしを□個買い、{b}円の箱に入れます。代金を○円とすると ○=□×{a}+{b} です。○が{a * k + b}のとき、□は?", str(k), (a, b, k)


UNITS = [
    ("整数と小数のしくみ", u1), ("体積", u2), ("比例", u3), ("小数のかけ算", u4), ("小数のわり算", u5),
    ("合同な図形", u6), ("図形の角", u7), ("偶数と奇数、倍数と約数", u8), ("分数と小数・整数の関係", u9),
    ("約分と通分", u10), ("分数のたし算とひき算", u11), ("平均", u12), ("単位量あたりの大きさ", u13),
    ("速さ", u14), ("図形の面積", u15), ("割合と百分率", u16), ("帯グラフと円グラフ", u17),
    ("正多角形と円周の長さ", u18), ("角柱と円柱", u19), ("数量の関係を表す式", u20),
]

rows = []
for i, (name, g) in enumerate(UNITS, 1):
    seen = {}
    tries = 0
    while len(seen) < 30:
        tries += 1
        assert tries < 20000, name
        r = g()
        if r is None:
            continue
        typ, lv, q, ans, p = r
        if q in seen:
            continue
        seen[q] = dict(grade=5, unit_no=i, unit=name, type=typ, level=lv, q=q, ans=ans, p=list(p))
    rows += sorted(seen.values(), key=lambda x: x['level'])

json.dump(rows, open('/home/claude/drill/drill_g5_math.json', 'w'), ensure_ascii=False, indent=1)
with open('/home/claude/drill/drill_g5_math.csv', 'w', newline='', encoding='utf-8-sig') as f:
    w = csv.writer(f)
    w.writerow(['学年', '単元No', '単元名', '型', 'レベル', '問題', '答え'])
    for r in rows:
        w.writerow([r['grade'], r['unit_no'], r['unit'], r['type'], r['level'], r['q'], r['ans']])
print(len(rows))
