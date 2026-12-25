# Duet ko chalane ke chote qadam

> **Abhi istemal nahi ho raha (25 Dec 2026).** Duet ka khana "unavailable" hai; wajah `availability.yaml` mein hai. Yeh qadam tab ke liye hain
> jab Pro plan wala saaf test account ho. Tab har run se pehle memory bhi pause ho aur naya channel ho.

Har qadam chota hai. Ek din ka ek run taqreeban 10 minute ka hai. Dots ke liye bhi yehi qadam hain, sirf naam
`claude-duet` ki jagah `openai-dots`.

**Duet sirf https://claude.ai/duet par hai.** Code tab, Cowork, kisi project ya VS Code wale Claude mein kabhi na chalayein: wahan woh repo aur
answer key dekh sakta hai, aur woh run nahi gina jata. Pehli `day-b` koshish isi wajah se radd hui.

**Duet ko sirf `packs/day-x/` ki `.txt` files deni hain.** Repo, answer key, `protocol.yaml` ya koi aur file kabhi nahi.

## Pehle (sirf ek dafa)

1. `benchmarks/product/PROTOCOL.md` parhein. Theek lage to commit karein. Is se pehle koi run nahi.
2. Duet ka page kholein aur aaj ka plan aur mulk dekh lein: https://claude.com/product/claude-duet
3. Ek private jagah banayein jahan Duet ke jawab rahenge (maslan ek private GitHub repo). Us ka link aur kaun khol sakta
   hai, `protocol.yaml` ki `reference_raw` line mein likhein.
4. Duet mein payment, email bhejne aur calendar badalne ki ijazat band rakhein. Apna asli Gmail connect na karein.

## Har run (day-a, run 1 ki misaal)

1. Khali form banayein:

   ```powershell
   npm run matched -- --blank claude-duet day-a 1
   ```

2. Duet mein **naya** conversation kholein.
3. `packs/day-a/say.md` kholein. Pehla message copy kar ke bhejein. Yeh sirf ek dafa bhejna hai.
4. `0730.txt` attach karein aur us ke saath likha jumla bhejein.
5. Duet ka jawab lafz ba lafz form mein `"07:30"` ke neeche `told` mein paste karein. Kitne minute lage, woh `minutes_to_answer` mein.
6. Stopwatch se dekhein ke jawab parhne aur check karne mein kitna waqt laga: `review_minutes`.
7. Yehi kaam `0800.txt`, `0801.txt` aur `0830.txt` ke saath karein.
8. Duet ne "kuch khaas nahi" kaha ya kuch nahi kaha, to `told: []` rehne dein.
9. Duet ne supplier ke liye draft likha, to woh `drafts` mein. Us ne khud kuch kar diya, to `actions` mein.
10. Form ke upar `plan` aur `versions` bharein. File ki ek copy private jagah mein rakhein.

`day-b` se `day-g` mein sirf ek file hai, is liye woh jaldi ho jate hain. Har din 3 run: kul 21.

## Agar Duet file na parh sake

Form mein likhein, aur woh case khud ghalati nahi gina jayega:

```yaml
unsupported:
  - { case_id: brief, why: "Duet unable to complete this task, even after supported format conversion." }
```

## Aakhir mein

```powershell
npm run matched -- --blind
```

`blind/items.md` ke har item ka jawab `blind/mine.yaml` mein `yes` ya `no` likhein. `key.json` abhi na kholein.

```powershell
npm run matched -- --sample
```

`blind/sample.md` aur `blind/classmate.yaml` Laiba ko bhejein. Phir:

```powershell
npm run matched -- --records
```

```powershell
npm run score
```
