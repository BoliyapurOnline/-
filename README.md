# Japanese Learning Studio — GitHub Pages Ready

## GitHub-এ অনলাইনে চালু করার সহজ নিয়ম

1. ZIP Extract করো।
2. GitHub-এ নতুন repository তৈরি করো (যেমন `japanese-learning-studio`)।
3. Extract করা ZIP-এর ভেতরের `index.html` এবং `data.js` ফাইল repository-র root-এ upload করো।
4. GitHub repository → **Settings** → **Pages** খোলো।
5. **Build and deployment** → **Deploy from a branch** নির্বাচন করো।
6. Branch `main`, folder `/ (root)` নির্বাচন করে **Save** করো।
7. GitHub Pages URL তৈরি হলে সেখানেই ওয়েবসাইট অনলাইনে পাওয়া যাবে।

## ফিচার
- N5 Lesson 1–25 এবং N4 Lesson 26–50
- মূল ফাইলের Vocabulary layout: Japanese, English, বাংলা, ব্যাখ্যা, ব্যবহার, উদাহরণ ও মনে রাখো
- Search, lesson navigation, quiz
- আলাদা Kanji character cards; প্রতিটি Kanji-র সঙ্গে নথিতে থাকা শব্দের উদাহরণ
- 🔊 Browser Text-to-Speech দিয়ে Japanese শব্দ/উদাহরণের উচ্চারণ শোনা (Japanese voice browser/device-এ থাকা প্রয়োজন)

## গুরুত্বপূর্ণ সীমাবদ্ধতা
- `index.html` এবং `data.js` একই ফোল্ডারে রাখতে হবে।
- Kanji-র একাধিক reading থাকতে পারে। তাই আলাদা অক্ষরের reading অনুমান না করে সংশ্লিষ্ট সম্পূর্ণ শব্দের pronunciation শোনানো হয়।
- GitHub Pages static hosting। এটি একা secure Admin Login, password protected editing বা database-এ live update দিতে পারে না। এর জন্য Supabase/Firebase Authentication + Database সংযুক্ত করতে হবে।
- Username/password কখনো HTML বা JavaScript ফাইলে hard-code কোরো না।

## Files
- `index.html` — website
- `data.js` — extracted N5/N4 lesson + Kanji data
- `README.md` — instructions
