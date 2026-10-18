'use strict';
// Interface languages. English is the source; other languages are dictionaries keyed by the exact
// English text, plus patterns for text with numbers in it. A MutationObserver translates whatever
// the game draws, so new screens need no extra wiring — only new dictionary entries.
// Scenario, rank and weapon names stay in English on purpose (that is how players say them).
(() => {
  const CAT = { Clicking: 'คลิก', Dynamic: 'ไดนามิก', Reactive: 'รีแอคทีฟ', Tracking: 'แทร็กกิ้ง', Switching: 'สลับเป้า', Custom: 'สร้างเอง' };
  const cat = (c) => CAT[c] || c;

  const TH = {
    // ---- navigation / shell
    'Scenarios': 'ฉากฝึก', 'Playlists': 'เพลย์ลิสต์', 'Create': 'สร้าง', 'Stats': 'สถิติ', 'Leaderboard': 'อันดับ', 'Settings': 'ตั้งค่า',
    'Not signed in': 'ยังไม่ได้เข้าสู่ระบบ', 'Saved on this device': 'บันทึกในเครื่องนี้', 'Sign in': 'เข้าสู่ระบบ', 'Sign in to save': 'เข้าสู่ระบบเพื่อบันทึก',
    'Cloud save on': 'บันทึกบนคลาวด์แล้ว', 'Syncing…': 'กำลังซิงก์…', 'Saving…': 'กำลังบันทึก…', 'Your Claude account': 'บัญชี Claude ของคุณ',
    'daily goal · no streak yet': 'เป้ารายวัน · ยังไม่มีสถิติต่อเนื่อง', 'daily goal': 'เป้ารายวัน', 'sens': 'เซนส์',
    'Shortcuts': 'ปุ่มลัด', 'What’s new': 'มีอะไรใหม่', 'Fan-made trainer. Not affiliated with Riot Games.': 'เทรนเนอร์ที่แฟนทำขึ้น ไม่เกี่ยวข้องกับ Riot Games',
    'trainer': 'เทรนเนอร์', 'Trainer': 'เทรนเนอร์', 'Loading the range…': 'กำลังโหลดสนามฝึก…',
    'Couldn’t start the trainer': 'เปิดเทรนเนอร์ไม่สำเร็จ', 'RELOAD': 'โหลดใหม่',
    'Change in Settings → Mouse': 'เปลี่ยนได้ที่ ตั้งค่า → เมาส์',
    'Open Settings → Account to sign in or back up your progress.': 'ไปที่ ตั้งค่า → บัญชี เพื่อเข้าสู่ระบบหรือสำรองความคืบหน้า',
    'Settings, stats and custom scenarios sync to your account.': 'ตั้งค่า สถิติ และฉากที่สร้างเอง ซิงก์กับบัญชีของคุณ',
    'Last session your browser didn’t give raw mouse input, so Windows mouse acceleration may have changed your aim. Use Chrome or Edge on desktop, or turn off “Enhance pointer precision” (steps in Settings → Mouse).':
      'รอบที่แล้วเบราว์เซอร์ไม่ได้ส่งค่าเมาส์แบบ Raw Input การเร่งเมาส์ของ Windows อาจทำให้เอมเพี้ยน ใช้ Chrome หรือ Edge บนคอมพิวเตอร์ หรือปิด “Enhance pointer precision” (ขั้นตอนอยู่ใน ตั้งค่า → เมาส์)',
    'This trainer needs a desktop browser with a mouse — it locks the cursor to aim, which phones and tablets do not support.':
      'เทรนเนอร์นี้ต้องใช้เบราว์เซอร์บนคอมพิวเตอร์และเมาส์ เพราะต้องล็อกเคอร์เซอร์เพื่อเล็ง ซึ่งมือถือและแท็บเล็ตทำไม่ได้',

    // ---- home / scenarios
    'Valorant aim trainer · in your browser': 'เทรนเนอร์เอม Valorant · เล่นบนเบราว์เซอร์', 'Sharpen every': 'ทุกการสะบัด', 'flick': 'ต้องคม',
    '40 scenarios, Valorant movement and spray, ranks from Iron to Radiant, and a coach that finds your weak spots.':
      '40 ฉากฝึก การเคลื่อนที่และสเปรย์แบบ Valorant แรงก์ตั้งแต่ Iron ถึง Radiant และโค้ชที่หาจุดอ่อนให้คุณ',
    'QUICK PLAY': 'เล่นเลย', 'TODAY’S ROUTINE': 'รูทีนวันนี้', 'Today\'s best': 'ดีที่สุดวันนี้', 'not played yet': 'ยังไม่ได้เล่น',
    'Attempts': 'จำนวนครั้ง', 'today': 'วันนี้', 'Daily streak': 'ต่อเนื่องรายวัน', 'days': 'วัน', 'PLAY DAILY': 'เล่นภารกิจวันนี้', 'TRY AGAIN': 'ลองอีกครั้ง',
    'Hitscan': 'Hitscan', 'Static': 'อยู่กับที่', 'Strafing': 'สเตรฟ', 'Bouncing': 'เด้งไปมา', '3D movement': 'เคลื่อนที่ 3 มิติ', 'Ground movement': 'วิ่งบนพื้น', 'Ballistic': 'พุ่งโค้ง', 'Orbiting': 'โคจรรอบตัว', 'Waves': 'มาเป็นชุด',
    'High score': 'คะแนนสูงสุด', 'Avg (10)': 'เฉลี่ย (10)', 'Plays': 'จำนวนรอบ', 'Score history': 'ประวัติคะแนน',
    'PLAY': 'เล่น', 'FREEPLAY': 'ฝึกอิสระ', 'Easy': 'ง่าย', 'Normal': 'ปกติ', 'Hard': 'ยาก', 'Adaptive': 'ปรับอัตโนมัติ', 'Difficulty': 'ความยาก',
    'Ranks are estimates against top human scores.': 'แรงก์เป็นค่าประมาณเทียบกับคะแนนของผู้เล่นระดับท็อป',
    'Preview': 'ตัวอย่าง', 'Unranked': 'ยังไม่มีแรงก์', 'Coach tip': 'เคล็ดลับจากโค้ช', 'Top rank reached': 'ถึงแรงก์สูงสุดแล้ว',
    'Untimed practice with slow motion. Nothing is saved.': 'ฝึกแบบไม่จับเวลา ปรับสโลว์โมชันได้ ไม่มีการบันทึก',
    'Add to favorites': 'เพิ่มในรายการโปรด', 'Remove from favorites': 'นำออกจากรายการโปรด', 'Favorite': 'รายการโปรด',
    'All': 'ทั้งหมด', 'Clicking': 'คลิก', 'Dynamic': 'ไดนามิก', 'Reactive': 'รีแอคทีฟ', 'Tracking': 'แทร็กกิ้ง', 'Switching': 'สลับเป้า', 'Custom': 'สร้างเอง', 'Favorites': 'รายการโปรด',
    'Sort': 'เรียง', 'Recommended': 'แนะนำ', 'Name': 'ชื่อ', 'Most played': 'เล่นบ่อยที่สุด', 'Recently played': 'เล่นล่าสุด', 'New': 'ใหม่',
    'Search scenarios…': 'ค้นหาฉากฝึก…', 'No scenarios match your search.': 'ไม่พบฉากฝึกที่ค้นหา',
    'Create your own': 'สร้างฉากของคุณเอง', 'Create your first scenario': 'สร้างฉากแรกของคุณ',
    'Build a scenario in the editor.': 'สร้างฉากฝึกในตัวแก้ไข', 'Build a scenario in the editor or play ones the community made.': 'สร้างฉากฝึกในตัวแก้ไข หรือเล่นฉากที่คอมมูนิตี้สร้างไว้',
    'Pick targets, movement and a weapon, then play it.': 'เลือกเป้า การเคลื่อนที่ และอาวุธ แล้วเล่นได้เลย',
    'World #1': 'อันดับ 1 ของโลก', 'You': 'คุณ', 'Loading world ranking…': 'กำลังโหลดอันดับโลก…', 'No scores yet': 'ยังไม่มีคะแนน',
    'Custom scenario': 'ฉากที่สร้างเอง', 'Made in the editor. Custom scenarios have no ranks.': 'สร้างในตัวแก้ไข ฉากที่สร้างเองไม่มีแรงก์', 'EDIT': 'แก้ไข',
    'Ranks are only given on Normal.': 'แรงก์ให้เฉพาะโหมดปกติ',
    'Easy: bigger, slower targets that stay longer.': 'ง่าย: เป้าใหญ่ขึ้น ช้าลง และอยู่นานขึ้น',
    'Hard: smaller, faster targets that vanish sooner.': 'ยาก: เป้าเล็กลง เร็วขึ้น และหายเร็วขึ้น',
    'Adaptive: targets shrink and speed up while you hit, and ease off when you miss.': 'ปรับอัตโนมัติ: ยิ่งยิงโดน เป้ายิ่งเล็กและเร็วขึ้น ถ้าพลาดจะง่ายลง',

    // coach tips per category
    'Prioritise accuracy first, then speed. Let your eyes lead to the next target before your hand moves.': 'เน้นความแม่นก่อน แล้วค่อยเร่งความเร็ว ให้สายตานำไปที่เป้าถัดไปก่อนมือจะขยับ',
    'Read the target’s direction before you click. Shoot where it is going, not where it was.': 'อ่านทิศทางของเป้าก่อนคลิก ยิงไปที่ที่มันกำลังจะไป ไม่ใช่ที่ที่มันเคยอยู่',
    'Keep your crosshair centred and relaxed. React to the target, don’t pre-guess its spot.': 'วางเป้าเล็งไว้กลางจอและผ่อนคลาย ตอบสนองต่อเป้า อย่าเดาตำแหน่งล่วงหน้า',
    'Smooth beats fast. Match the target’s speed and correct gently instead of over-flicking.': 'นิ่งดีกว่าเร็ว ขยับให้ความเร็วเท่าเป้า และแก้ทีละนิดแทนการสะบัดเกิน',
    'Finish the kill, then snap to the next nearest target. Plan the path while you’re still firing.': 'ยิงให้จบก่อน แล้วค่อยสะบัดไปเป้าที่ใกล้ที่สุด วางแผนเส้นทางระหว่างที่ยังยิงอยู่',
    'Play it a few times to set a baseline, then change one setting at a time in the editor.': 'เล่นสักสองสามรอบเพื่อดูพื้นฐาน แล้วค่อยปรับทีละค่าในตัวแก้ไข',

    // ---- playlists
    'Routines': 'รูทีน', 'Scenarios run back to back. Press': 'ฉากจะเล่นต่อกันไปเรื่อยๆ กด', 'on the results screen for the next one — you get a summary at the end.': 'ที่หน้าผลลัพธ์เพื่อไปฉากถัดไป แล้วจะได้สรุปผลตอนจบ',
    'START ROUTINE': 'เริ่มรูทีน', 'Your playlists': 'เพลย์ลิสต์ของคุณ', '+ NEW PLAYLIST': '+ เพลย์ลิสต์ใหม่', 'Featured playlists': 'เพลย์ลิสต์แนะนำ',
    'Build your own routine from any scenarios, in any order. It syncs with your account.': 'สร้างรูทีนของคุณเองจากฉากไหนก็ได้ เรียงยังไงก็ได้ และซิงก์กับบัญชีของคุณ',
    'Build your own routine from any scenarios, custom ones included.': 'สร้างรูทีนของคุณเองจากฉากไหนก็ได้ รวมถึงฉากที่สร้างเอง',
    'Benchmark': 'วัดระดับ', 'PLAY PLAYLIST': 'เล่นเพลย์ลิสต์',
    'Aim Benchmark': 'Aim Benchmark',
    'Seven scenarios across every skill, always on Normal at your real sensitivity. Finish it for one overall rank plus a rank per category — retake it every week or two to measure progress.': 'เจ็ดฉากครอบคลุมทุกทักษะ เล่นโหมดปกติด้วยเซนส์จริงของคุณเสมอ จบแล้วจะได้แรงก์รวมและแรงก์แยกแต่ละหมวด ทำซ้ำทุกหนึ่งถึงสองสัปดาห์เพื่อวัดพัฒนาการ',
    'Five minutes before ranked: micro corrections, clicking, one-taps, reaction and tracking.': 'ห้านาทีก่อนลงแรงก์: ปรับเล็กๆ คลิก วันแท็ป รีแอคชัน และแทร็กกิ้ง',
    'Static clicking from speed to precision.': 'คลิกเป้านิ่ง ตั้งแต่ความเร็วจนถึงความแม่น',
    'Moving targets you have to read before you click.': 'เป้าเคลื่อนที่ที่ต้องอ่านทางก่อนคลิก',
    'Smooth, reactive and 3D tracking.': 'แทร็กกิ้งแบบนิ่ง แบบรีแอคทีฟ และแบบ 3 มิติ',
    'Kill, switch, repeat.': 'ยิงให้ตาย สลับเป้า ทำซ้ำ',
    'Crosshair placement and one-taps — the Valorant essentials.': 'การวางเป้าเล็งและวันแท็ป พื้นฐานสำคัญของ Valorant',
    'Gunfight practice with real Valorant damage: Sheriff, Vandal, Operator and Phantom.': 'ฝึกดวลปืนด้วยดาเมจจริงของ Valorant: Sheriff, Vandal, Operator และ Phantom',
    'The skills guides rank highest: crosshair placement, counter-strafing, first-shot accuracy and spray control.': 'ทักษะที่ไกด์จัดว่าสำคัญที่สุด: การวางเป้าเล็ง เคาน์เตอร์สเตรฟ ความแม่นนัดแรก และการคุมสเปรย์',
    'Playlist complete ✓': 'จบเพลย์ลิสต์แล้ว ✓', 'Benchmark rank': 'แรงก์วัดระดับ',
    'Edit playlist': 'แก้ไขเพลย์ลิสต์', 'New playlist': 'เพลย์ลิสต์ใหม่', 'Add scenarios': 'เพิ่มฉากฝึก', 'In this playlist': 'ในเพลย์ลิสต์นี้',
    'Add scenarios from the left. The same one can appear more than once.': 'เพิ่มฉากจากด้านซ้าย ฉากเดียวกันใส่ซ้ำได้',
    'SAVE PLAYLIST': 'บันทึกเพลย์ลิสต์', 'CANCEL': 'ยกเลิก', 'DELETE': 'ลบ', 'CLICK AGAIN TO DELETE': 'คลิกอีกครั้งเพื่อลบ', 'Search…': 'ค้นหา…', 'No matches.': 'ไม่พบผลลัพธ์',
    'Move up': 'เลื่อนขึ้น', 'Move down': 'เลื่อนลง', 'Remove': 'นำออก',

    // ---- create (editor) + community
    'Scenario editor': 'ตัวแก้ไขฉากฝึก',
    'Build a scenario, watch the live preview, then play it or share it as a code. Saved scenarios appear under Custom in Scenarios.': 'สร้างฉากฝึก ดูตัวอย่างสด แล้วเล่นหรือแชร์เป็นโค้ด ฉากที่บันทึกไว้จะอยู่ในหมวด สร้างเอง ของหน้าฉากฝึก',
    'Basics': 'พื้นฐาน', 'Weapon': 'อาวุธ', 'Hitscan (click)': 'Hitscan (คลิก)', 'Beam (tracking)': 'ลำแสง (แทร็กกิ้ง)', 'Duration': 'ระยะเวลา',
    'Targets': 'เป้า', 'Type': 'ประเภท', 'Spheres': 'ลูกกลม', 'Bots (with heads)': 'บอท (มีหัว)', 'Count': 'จำนวน', 'Size': 'ขนาด', 'To kill': 'ยิงกี่นัดถึงตาย', 'Lifetime': 'อยู่ได้นาน',
    'Spawning': 'การเกิด', 'Pattern': 'รูปแบบ', 'On a wall': 'บนกำแพง', 'Wide arc': 'โค้งกว้าง', 'All around you': 'รอบตัวคุณ', 'On the ground': 'บนพื้น',
    'Grid (tile frenzy)': 'ตาราง (แบบ Tile Frenzy)', 'Micro-flicks (near the last one)': 'ไมโครฟลิก (ใกล้เป้าก่อนหน้า)', 'Peek from cover (crosshair placement)': 'โผล่จากที่กำบัง (ฝึกวางเป้าเล็ง)',
    'Bots swing out from behind boxes one at a time. Spread adds boxes (3–5), Distance pushes them back, Max speed is how fast they peek and Lifetime how long they stay out.': 'บอทจะโผล่ออกมาจากหลังกล่องทีละตัว ค่ากระจายเพิ่มจำนวนกล่อง (3–5) ระยะทางดันกล่องออกไปไกลขึ้น ความเร็วสูงสุดคือความเร็วตอนโผล่ และอยู่ได้นานคือเวลาที่บอทอยู่ข้างนอก',
    'Distance': 'ระยะทาง', 'Spread': 'การกระจาย', 'Respawn': 'การเกิดใหม่', 'One at a time': 'ทีละตัว', 'In waves': 'มาเป็นชุด', 'Respawn delay': 'หน่วงก่อนเกิดใหม่',
    'Movement': 'การเคลื่อนที่', 'Strafe (A-D)': 'สเตรฟ (A-D)', 'Bounce': 'เด้งไปมา', 'Float in 3D': 'ลอยแบบ 3 มิติ', 'Max speed': 'ความเร็วสูงสุด', 'Direction change': 'เปลี่ยนทิศทุกๆ',
    'Live preview': 'ตัวอย่างสด', 'New scenario': 'ฉากใหม่', 'New scenario (not saved yet)': 'ฉากใหม่ (ยังไม่ได้บันทึก)', 'Editing saved scenario': 'กำลังแก้ไขฉากที่บันทึกไว้',
    'SAVE & PLAY': 'บันทึกและเล่น', 'SAVE': 'บันทึก', 'PUBLISH TO COMMUNITY': 'เผยแพร่สู่คอมมูนิตี้', 'PUBLISHED ✓': 'เผยแพร่แล้ว ✓',
    'Copy share code': 'คัดลอกโค้ดแชร์', 'Delete': 'ลบ', 'Import': 'นำเข้า', 'Your scenarios': 'ฉากของคุณ', 'Edit': 'แก้ไข', 'Play': 'เล่น', 'Not played yet': 'ยังไม่ได้เล่น',
    'No custom scenarios yet. Build one, then press Save.': 'ยังไม่มีฉากที่สร้างเอง สร้างขึ้นมาแล้วกดบันทึก',
    'Paste a scenario code (VAIM1.…)': 'วางโค้ดฉาก (VAIM1.…)', 'Scenario code': 'โค้ดฉาก',
    'Workshop': 'เวิร์กช็อป', 'Community scenarios': 'ฉากจากคอมมูนิตี้', 'Newest': 'ใหม่ล่าสุด', 'Refresh': 'รีเฟรช',
    'Search name or author…': 'ค้นหาชื่อหรือผู้สร้าง…', 'Search community scenarios': 'ค้นหาฉากจากคอมมูนิตี้',
    'ADD TO MINE': 'เพิ่มเป็นของฉัน', 'IN YOUR LIST': 'อยู่ในรายการแล้ว', 'UNPUBLISH': 'เลิกเผยแพร่', 'CLICK AGAIN': 'คลิกอีกครั้ง',
    'Loading community scenarios…': 'กำลังโหลดฉากจากคอมมูนิตี้…', 'Couldn’t load community scenarios. Try Refresh.': 'โหลดฉากจากคอมมูนิตี้ไม่สำเร็จ ลองกดรีเฟรช',
    'No community scenarios yet. Build one above and press “Publish”.': 'ยังไม่มีฉากจากคอมมูนิตี้ สร้างฉากด้านบนแล้วกด “เผยแพร่”',
    'The community workshop isn’t switched on for this site yet. Check back soon.': 'เวิร์กช็อปคอมมูนิตี้ยังไม่เปิดใช้งานบนเว็บนี้ แวะกลับมาใหม่เร็วๆ นี้',

    // ---- leaderboard
    'Compete': 'แข่งขัน', 'Best score per player. Only Normal difficulty at the scenario’s own length and your real sensitivity counts.': 'คะแนนที่ดีที่สุดของแต่ละคน นับเฉพาะโหมดปกติ ความยาวตามฉาก และเซนส์จริงของคุณ',
    'Play this': 'เล่นฉากนี้', 'Player': 'ผู้เล่น', 'Score': 'คะแนน', 'When': 'เมื่อ', 'Accuracy': 'ความแม่นยำ', 'Loading…': 'กำลังโหลด…',
    'No scores yet. Be the first.': 'ยังไม่มีคะแนน มาเป็นคนแรกกัน', 'Couldn’t load the leaderboard. Try again in a moment.': 'โหลดตารางอันดับไม่สำเร็จ ลองใหม่อีกครั้ง',
    'Sign in (Settings → Account) to put your scores on the board.': 'เข้าสู่ระบบ (ตั้งค่า → บัญชี) เพื่อขึ้นตารางอันดับ',
    'You appear as “Anonymous”. Pick a name in Settings → Account.': 'คุณแสดงเป็น “ไม่ระบุชื่อ” ตั้งชื่อได้ที่ ตั้งค่า → บัญชี',
    'You don’t have a score on this board yet.': 'คุณยังไม่มีคะแนนในตารางนี้', 'Anonymous': 'ไม่ระบุชื่อ',
    'View leaderboard': 'ดูตารางอันดับ', 'Submitting to the leaderboard…': 'กำลังส่งคะแนน…',
    'Couldn’t reach the leaderboard. Your score is still saved.': 'เชื่อมต่อตารางอันดับไม่ได้ แต่คะแนนของคุณยังถูกบันทึกอยู่',
    'Sign in to put this score on the global leaderboard.': 'เข้าสู่ระบบเพื่อนำคะแนนนี้ขึ้นตารางอันดับโลก',

    // ---- stats
    'Progress': 'ความคืบหน้า', 'Skill profile': 'โปรไฟล์ทักษะ', 'avg rank by category': 'แรงก์เฉลี่ยแต่ละหมวด', 'Runs per day': 'จำนวนรอบต่อวัน', 'last 14 days': '14 วันล่าสุด',
    'Time by category': 'เวลาแต่ละหมวด', 'minutes trained': 'นาทีที่ฝึก', 'AI training plan': 'แผนฝึกจาก AI', 'Stop': 'หยุด', 'Analyse my training': 'วิเคราะห์การฝึกของฉัน',
    'Claude reads your scores, ranks, accuracy and trends across every scenario, points out your weak spots, and builds a routine you can play right away.': 'Claude จะอ่านคะแนน แรงก์ ความแม่น และแนวโน้มของทุกฉาก ชี้จุดอ่อน และสร้างรูทีนที่เล่นได้ทันที',
    'Sends your score history and settings to Claude, using your Claude account.': 'ส่งประวัติคะแนนและการตั้งค่าไปให้ Claude ผ่านบัญชี Claude ของคุณ',
    'All scenarios played': 'ฉากที่เล่นแล้วทั้งหมด', 'Clear all stats': 'ล้างสถิติทั้งหมด', 'Click again to delete all stats': 'คลิกอีกครั้งเพื่อลบสถิติทั้งหมด',
    'Scenario': 'ฉากฝึก', 'Rank': 'แรงก์', 'Avg (last 10)': 'เฉลี่ย (10 ล่าสุด)', 'Last played': 'เล่นล่าสุด',
    'Runs': 'รอบ', 'Time trained': 'เวลาที่ฝึก', 'min': 'นาที', 'Day streak': 'ต่อเนื่อง (วัน)', 'start one today': 'เริ่มวันนี้เลย', 'trained today': 'ฝึกวันนี้แล้ว', 'play today to keep it': 'เล่นวันนี้เพื่อรักษาสถิติ',
    'Avg accuracy': 'ความแม่นเฉลี่ย', 'Best rank': 'แรงก์ดีที่สุด', 'highest across scenarios': 'สูงสุดจากทุกฉาก',
    'No runs yet. Play a scenario and your stats show up here.': 'ยังไม่มีข้อมูล เล่นสักฉากแล้วสถิติจะขึ้นที่นี่', 'No runs in the last 14 days': 'ไม่มีการเล่นใน 14 วันที่ผ่านมา',
    'No runs yet — play to start your history': 'ยังไม่มีข้อมูล เล่นเพื่อเริ่มสร้างประวัติ', 'Play scenarios to build your profile': 'เล่นฉากฝึกเพื่อสร้างโปรไฟล์', 'not played': 'ยังไม่ได้เล่น',
    'Skill profile by category': 'โปรไฟล์ทักษะแยกตามหมวด', 'Deleted scenario': 'ฉากที่ถูกลบ', 'just now': 'เมื่อสักครู่',

    // ---- settings
    'Configuration': 'การตั้งค่า', 'Reset to defaults': 'คืนค่าเริ่มต้น', 'Mouse': 'เมาส์', 'Crosshair': 'เป้าเล็ง', 'Game': 'เกม', 'Audio': 'เสียง', 'Account': 'บัญชี',
    'Sensitivity': 'ความไว (เซนส์)', 'Sensitivity scale': 'สเกลเซนส์', 'Mouse DPI': 'DPI เมาส์', 'Sensitivity randomizer': 'สุ่มเซนส์', 'Off': 'ปิด', 'off': 'ปิด', 'none': 'ไม่มี',
    '±5% per run': '±5% ต่อรอบ', '±10% per run': '±10% ต่อรอบ', '±15% per run': '±15% ต่อรอบ',
    'Changes your sensitivity slightly each run so practice doesn’t go on autopilot. Small changes help most; benchmarks and the Daily Challenge always use your real sensitivity.': 'ปรับเซนส์เล็กน้อยทุกรอบเพื่อไม่ให้ฝึกแบบอัตโนมัติจนเคยชิน ปรับนิดเดียวได้ผลที่สุด ส่วนการวัดระดับและภารกิจประจำวันจะใช้เซนส์จริงเสมอ',
    'Same feel in: CS2 / CS:GO / Apex': 'ความรู้สึกเท่ากันใน: CS2 / CS:GO / Apex',
    'Raw input: not checked yet': 'Raw input: ยังไม่ได้ตรวจ',
    'Your browser passes raw mouse counts, so Windows acceleration does not affect aiming.': 'เบราว์เซอร์ส่งค่าเมาส์แบบดิบ การเร่งเมาส์ของ Windows จึงไม่มีผลกับการเล็ง',
    "These apply only when raw input is off: in browsers that don't support it (Firefox, Safari) or when you pick System cursor. Set the pointer speed to match Windows Settings → Mouse → Mouse pointer speed (the middle notch is 6/11), and the trainer divides it back out so your sensitivity matches Valorant. Use Fine-tune if it still feels off, for example with display scaling. \"Enhance pointer precision\" is acceleration and can't be corrected, so turn it off.":
      'ใช้เฉพาะตอนที่ Raw input ปิด: ในเบราว์เซอร์ที่ไม่รองรับ (Firefox, Safari) หรือเมื่อเลือกเคอร์เซอร์ระบบ ตั้งความเร็วพอยน์เตอร์ให้ตรงกับ Windows Settings → Mouse → Mouse pointer speed (ขีดกลางคือ 6/11) แล้วเทรนเนอร์จะหักค่าออกให้เซนส์ตรงกับ Valorant ถ้ายังรู้สึกไม่ตรงให้ใช้ปรับละเอียด เช่น กรณีสเกลหน้าจอ ส่วน "Enhance pointer precision" คือการเร่งเมาส์ที่แก้ไม่ได้ ให้ปิดไว้', 'It is checked when you start a scenario.': 'จะตรวจตอนเริ่มเล่นฉาก', 'Raw input: on': 'Raw input: เปิดอยู่',
    'Sensitivity finder': 'ตัวหาเซนส์', 'FIND MY SENSITIVITY': 'หาเซนส์ของฉัน',
    'Not sure your sensitivity is right? Play six 15-second flick rounds at slightly lower and higher values, pick what feels better, and get a recommendation. About two minutes.': 'ไม่แน่ใจว่าเซนส์เหมาะไหม? เล่นรอบสะบัด 15 วินาที หกรอบ ด้วยเซนส์ต่ำลงและสูงขึ้นเล็กน้อย เลือกอันที่รู้สึกดีกว่า แล้วรับคำแนะนำ ใช้เวลาประมาณสองนาที',
    'Without raw input': 'เมื่อไม่มี Raw input', 'Mouse input': 'การรับค่าเมาส์', 'Raw input (recommended)': 'Raw input (แนะนำ)', 'System cursor': 'เคอร์เซอร์ระบบ',
    'Windows pointer speed': 'ความเร็วพอยน์เตอร์ Windows', 'Fine-tune': 'ปรับละเอียด',
    'Paste Valorant crosshair code (0;P;…)': 'วางโค้ดเป้าเล็ง Valorant (0;P;…)', 'Color': 'สี', 'Outlines': 'ขอบ', 'Outline opacity': 'ความทึบของขอบ', 'Outline thickness': 'ความหนาของขอบ',
    'Center dot': 'จุดกลาง', 'Dot opacity': 'ความทึบของจุด', 'Dot thickness': 'ขนาดจุด', 'Inner lines': 'เส้นใน', 'Outer lines': 'เส้นนอก', 'Show': 'แสดง', 'Opacity': 'ความทึบ', 'Length': 'ความยาว', 'Thickness': 'ความหนา', 'Offset': 'ระยะห่าง',
    'Sizes are in screen pixels, like Valorant. Movement and firing error are ignored (the trainer has no spread).': 'ขนาดเป็นพิกเซลบนจอเหมือน Valorant ไม่มีการขยายเป้าตอนเดินหรือยิง',
    'General': 'ทั่วไป', 'View': 'มุมมอง', 'Horizontal FOV': 'FOV แนวนอน', 'Map theme': 'ธีมแผนที่', 'Training Grey': 'เทาฝึกซ้อม', 'Valorant Range': 'สนามฝึก Valorant', 'Midnight': 'เที่ยงคืน', 'Daylight': 'กลางวัน',
    'Render quality': 'คุณภาพกราฟิก', 'High (sharpest)': 'สูง (คมที่สุด)', 'Balanced': 'สมดุล', 'Performance (most FPS)': 'ประสิทธิภาพ (FPS สูงสุด)',
    'Target color': 'สีเป้า', 'Target size': 'ขนาดเป้า', 'Health bars': 'แถบเลือด', 'Show beam': 'แสดงลำแสง', 'Scenario default': 'ค่าเริ่มต้นของฉาก',
    'Daily goal': 'เป้ารายวัน', 'Countdown': 'นับถอยหลัง', 'WASD movement': 'เดินด้วย WASD', 'Movement inaccuracy': 'ความคลาดเคลื่อนตอนเดิน', 'Language': 'ภาษา',
    'Like Valorant: Valorant guns (Vandal, Phantom, Sheriff, Operator) are only accurate when you\'ve stopped. Stop by tapping the opposite key (counter-strafing). Hitscan and beam ignore this.': 'เหมือน Valorant: ปืนของ Valorant (Vandal, Phantom, Sheriff, Operator) จะแม่นเฉพาะตอนหยุดนิ่ง หยุดด้วยการแตะปุ่มทิศตรงข้าม (เคาน์เตอร์สเตรฟ) ส่วน Hitscan และลำแสงไม่ได้รับผลนี้',
    'Ranks scale with duration, so a 30 s run is judged against half the 60 s benchmark.': 'แรงก์ปรับตามระยะเวลา รอบ 30 วินาทีจะเทียบกับครึ่งหนึ่งของเกณฑ์ 60 วินาที',
    'Volume': 'ระดับเสียง', 'Shot sound': 'เสียงยิง', 'Hit sound': 'เสียงโดนเป้า', 'Sound pack': 'ชุดเสียง', 'Classic': 'คลาสสิก', 'Click': 'คลิก', 'Pop': 'ป๊อป', 'Bell': 'ระฆัง', 'Arcade': 'อาร์เคด', 'Test': 'ทดสอบ',
    'Account & cloud save': 'บัญชีและการบันทึกบนคลาวด์', 'Backup code': 'โค้ดสำรอง', 'Copy backup code': 'คัดลอกโค้ดสำรอง', 'Restore from code': 'กู้คืนจากโค้ด', 'Run first-time setup again': 'ตั้งค่าเริ่มต้นใหม่อีกครั้ง',
    'Copies your settings, scores and custom scenarios as one code. Paste it here in another browser to move your progress. Scores are merged, never overwritten.': 'คัดลอกการตั้งค่า คะแนน และฉากที่สร้างเองเป็นโค้ดเดียว นำไปวางในเบราว์เซอร์อื่นเพื่อย้ายความคืบหน้า คะแนนจะถูกรวมกัน ไม่มีการเขียนทับ',
    'Paste a backup code here to restore it': 'วางโค้ดสำรองที่นี่เพื่อกู้คืน',
    'Not signed in to an account that can save here, so progress is kept in this browser only. Move your progress with a backup code below.': 'ยังไม่ได้เข้าสู่ระบบด้วยบัญชีที่บันทึกได้ ความคืบหน้าจึงเก็บไว้ในเบราว์เซอร์นี้เท่านั้น ย้ายความคืบหน้าได้ด้วยโค้ดสำรองด้านล่าง',
    'Sign-in uses your Claude account, so there’s no separate password to make or remember. Your saved data is private: only you can read it, not even the trainer’s owner.': 'การเข้าสู่ระบบใช้บัญชีของคุณ ไม่ต้องตั้งหรือจำรหัสผ่านเพิ่ม ข้อมูลที่บันทึกเป็นส่วนตัว อ่านได้เฉพาะคุณ แม้แต่เจ้าของเทรนเนอร์ก็อ่านไม่ได้',
    'Sign in to save your progress': 'เข้าสู่ระบบเพื่อบันทึกความคืบหน้า',
    'Your settings, scores and custom scenarios follow you to any device, and your best scores go on the leaderboards.': 'การตั้งค่า คะแนน และฉากที่สร้างเองจะตามคุณไปทุกอุปกรณ์ และคะแนนที่ดีที่สุดจะขึ้นตารางอันดับ',
    'Settings, scores and custom scenarios save to your account automatically.': 'การตั้งค่า คะแนน และฉากที่สร้างเองบันทึกลงบัญชีของคุณอัตโนมัติ',
    'Leaderboard name': 'ชื่อในตารางอันดับ', 'Pick a name': 'ตั้งชื่อ', 'Save name': 'บันทึกชื่อ', 'Sign out': 'ออกจากระบบ',
    '2–20 letters, numbers, spaces, dots, dashes or underscores. Until you pick one you show as “Anonymous”.': 'ตัวอักษร ตัวเลข ช่องว่าง จุด ขีด หรือขีดล่าง 2–20 ตัว ถ้ายังไม่ตั้งชื่อจะแสดงเป็น “ไม่ระบุชื่อ”',

    // ---- sign-in pop-up
    'Save your settings and scores to any device and join the leaderboards.': 'บันทึกการตั้งค่าและคะแนนไว้ใช้ได้ทุกอุปกรณ์ และเข้าร่วมตารางอันดับ',
    'Continue with Google': 'ดำเนินการต่อด้วย Google', 'Continue with Discord': 'ดำเนินการต่อด้วย Discord', 'Continue with GitHub': 'ดำเนินการต่อด้วย GitHub', 'Continue with Twitch': 'ดำเนินการต่อด้วย Twitch',
    'or use email': 'หรือใช้อีเมล', 'Email me a sign-in link': 'ส่งลิงก์เข้าสู่ระบบทางอีเมล', 'No password needed. Your email is never shown to other players.': 'ไม่ต้องใช้รหัสผ่าน อีเมลของคุณจะไม่แสดงให้ผู้เล่นคนอื่นเห็น',
    'NOT NOW': 'ไว้ทีหลัง', 'Email address': 'อีเมล',
    'Check your inbox: we sent a sign-in link to': 'เช็กกล่องจดหมาย: เราส่งลิงก์เข้าสู่ระบบไปที่', '. Open it on this device.': ' เปิดลิงก์บนอุปกรณ์นี้',

    // ---- HUD / pause / results
    'Kills': 'คิล', 'Damage': 'ดาเมจ', 'Ammo': 'กระสุน', 'move ·': 'เดิน ·', 'jump ·': 'กระโดด ·', 'restart ·': 'เริ่มใหม่ ·', 'pause': 'หยุดชั่วคราว', 'No PB yet': 'ยังไม่มีสถิติ',
    'Click to start': 'คลิกเพื่อเริ่ม', 'Click to resume': 'คลิกเพื่อเล่นต่อ',
    'Paused': 'หยุดชั่วคราว', 'PAUSED': 'หยุดชั่วคราว', 'RESUME': 'เล่นต่อ', 'RESTART': 'เริ่มใหม่', 'MAIN MENU': 'เมนูหลัก',
    'Speed': 'ความเร็ว', 'END & SEE STATS': 'จบและดูสถิติ', 'New targets use the new size. Freeplay is untimed and never saved.': 'เป้าใหม่จะใช้ขนาดใหม่ โหมดฝึกอิสระไม่จับเวลาและไม่บันทึก',
    'Shot map': 'แผนที่การยิง', 'Hit': 'โดน', 'Miss': 'พลาด', 'Average': 'ค่าเฉลี่ย', 'Aim insights': 'วิเคราะห์การเล็ง', 'AI coach': 'โค้ช AI', 'Ask AI coach': 'ถามโค้ช AI',
    'Sends this run’s numbers and your settings to Claude, using your Claude account.': 'ส่งตัวเลขของรอบนี้และการตั้งค่าไปให้ Claude ผ่านบัญชี Claude ของคุณ',
    'NEXT': 'ถัดไป', 'PLAY AGAIN': 'เล่นอีกครั้ง', 'COPY RESULT': 'คัดลอกผลลัพธ์', 'MENU': 'เมนู', 'First run recorded': 'บันทึกรอบแรกแล้ว', 'NEW PB': 'สถิติใหม่',
    'Your crosshair at each shot, relative to the target. The circle is its edge.': 'ตำแหน่งเป้าเล็งตอนยิงแต่ละนัดเทียบกับเป้า วงกลมคือขอบเป้า',
    'Avg time/kill': 'เวลาเฉลี่ย/คิล', 'Headshot %': 'เฮดช็อต %', 'Missed targets': 'เป้าที่หลุด', 'Eliminated': 'กำจัดได้', 'Placement error': 'ระยะคลาดของเป้าเล็ง', 'Crosshair height': 'ความสูงเป้าเล็ง',
    'on target': 'ตรงเป้า', 'Shots while moving': 'ยิงขณะเดิน', 'Clean stops': 'หยุดก่อนยิงได้ดี', 'First 4 rounds': '4 นัดแรก', 'Later rounds': 'นัดถัดมา', 'Reaction time': 'เวลาตอบสนอง',
    'Speed match': 'ความเร็วตรงกับเป้า', 'Horiz / vert': 'แนวนอน / แนวตั้ง', 'Adaptive level': 'ระดับปรับอัตโนมัติ', 'Shots': 'นัดที่ยิง',
    'Freeplay': 'ฝึกอิสระ', 'Play it timed to get a rank': 'เล่นแบบจับเวลาเพื่อรับแรงก์', 'Freeplay run: practice only, not saved and not ranked': 'รอบฝึกอิสระ: ฝึกอย่างเดียว ไม่บันทึกและไม่คิดแรงก์',
    'Ranks are only given on Normal': 'แรงก์ให้เฉพาะโหมดปกติ', 'Custom scenarios have no ranks': 'ฉากที่สร้างเองไม่มีแรงก์',
    'Strength': 'จุดแข็ง', 'Fix': 'ต้องแก้', 'Note': 'หมายเหตุ',
    // insight titles
    'Accounts, levels and smarter training': 'บัญชี เลเวล และการฝึกที่ฉลาดขึ้น', 'Adaptive stayed easy': 'โหมดปรับอัตโนมัติยังง่ายอยู่', 'Aim higher': 'เล็งให้สูงขึ้น',
    'Balanced errors': 'ความผิดพลาดสมดุล', 'Clean counter-strafes': 'เคาน์เตอร์สเตรฟเนียน', 'Clicking too early': 'คลิกเร็วเกินไป', 'Consistent offset': 'ยิงเยื้องสม่ำเสมอ',
    'Crosshair too high': 'เป้าเล็งสูงเกินไป', 'Crosshair too low': 'เป้าเล็งต่ำเกินไป', 'Fast reactions': 'ตอบสนองเร็ว', 'Headshot discipline': 'วินัยเฮดช็อต', 'Hold the angle': 'ล็อกมุมไว้',
    'Locked on': 'ล็อกเป้าแน่น', 'Losing the spray': 'คุมสเปรย์ไม่อยู่', 'Low time on target': 'อยู่บนเป้าน้อย', 'Match the target’s speed': 'ขยับให้เร็วเท่าเป้า', 'Misses while still': 'พลาดตอนเป้าเล็งนิ่ง',
    'No clear weakness': 'ไม่มีจุดอ่อนชัดเจน', 'Overflicking': 'สะบัดเลยเป้า', 'Pushed the difficulty': 'ดันความยากขึ้นได้', 'Running ahead': 'นำหน้าเป้า', 'Shooting on the move': 'ยิงขณะเดิน',
    'Signs of fatigue': 'เริ่มล้า', 'Slow first move': 'ขยับช้า', 'Smooth speed matching': 'ตามความเร็วเป้าได้นิ่ง', 'Spray under control': 'คุมสเปรย์อยู่', 'Strong crosshair placement': 'วางเป้าเล็งดีมาก',
    'Targets got away': 'เป้าหลุดไป', 'Trailing behind': 'ตามหลังเป้า', 'Underflicking': 'สะบัดไม่ถึงเป้า', 'Very accurate': 'แม่นมาก',
    'Weaker horizontal tracking': 'แทร็กแนวนอนยังอ่อน', 'Weaker vertical tracking': 'แทร็กแนวตั้งยังอ่อน',
    // insight bodies without numbers
    'Short daily sessions (about 15–20 minutes) improve aim more than long ones. Consider finishing while you’re still sharp.': 'ฝึกสั้นๆ ทุกวัน (ประมาณ 15–20 นาที) ช่วยพัฒนาเอมได้มากกว่าฝึกนานๆ ลองจบตอนที่ยังคมอยู่',
    'The difficulty never went above Normal. Aim for 80% accuracy with no targets escaping to make it level up.': 'ความยากไม่เคยเกินระดับปกติ พยายามแม่น 80% และไม่ให้เป้าหลุดเพื่อให้ความยากเพิ่มขึ้น',
    'Your off-target time was split evenly between trailing and overtaking, so work on smoothness rather than speed.': 'ช่วงที่หลุดเป้าแบ่งเท่าๆ กันระหว่างตามหลังและแซงหน้า ให้ฝึกความนิ่งมากกว่าความเร็ว',
    'Not enough shots this run to spot a pattern.': 'รอบนี้ยิงน้อยเกินไปที่จะเห็นรูปแบบ', 'Nothing stood out this run. Stay consistent and push the score.': 'รอบนี้ไม่มีอะไรโดดเด่น รักษาความสม่ำเสมอแล้วดันคะแนนต่อ',

    // ---- onboarding / help / what's new
    'Welcome': 'ยินดีต้อนรับ', 'Train your Valorant aim': 'ฝึกเอม Valorant ของคุณ', 'Short daily drills with Valorant movement, guns and ranks. Setup takes under a minute.': 'ฝึกสั้นๆ ทุกวันด้วยการเคลื่อนที่ ปืน และแรงก์แบบ Valorant ตั้งค่าใช้เวลาไม่ถึงนาที',
    '40+ scenarios': 'มากกว่า 40 ฉาก', 'Clicking, tracking, switching, crosshair placement, spray and counter-strafing.': 'คลิก แทร็กกิ้ง สลับเป้า วางเป้าเล็ง สเปรย์ และเคาน์เตอร์สเตรฟ',
    'Ranks from Iron to Radiant': 'แรงก์ตั้งแต่ Iron ถึง Radiant', 'Every scenario is ranked against top human scores.': 'ทุกฉากจัดแรงก์เทียบกับคะแนนผู้เล่นระดับท็อป',
    'A coach after every run': 'โค้ชหลังจบทุกรอบ', 'Spots overflicks, slow reactions and shaky tracking, then tells you what to fix.': 'จับการสะบัดเลยเป้า การตอบสนองช้า และแทร็กไม่นิ่ง แล้วบอกว่าต้องแก้อะไร',
    'Skip setup': 'ข้ามการตั้งค่า', 'GET STARTED': 'เริ่มเลย', 'Match your in-game feel': 'ตั้งให้ตรงกับในเกม',
    'Use your exact in-game sensitivity and mouse DPI so the aim you build here carries over.': 'ใช้เซนส์และ DPI เมาส์เดียวกับในเกม เพื่อให้เอมที่ฝึกที่นี่ใช้ได้จริงในเกม',
    'Game': 'เกม', 'In-game sensitivity': 'เซนส์ในเกม', 'That’s': 'เท่ากับ', 'Not sure? Use the Sensitivity Finder later in Settings → Mouse.': 'ไม่แน่ใจ? ใช้ตัวหาเซนส์ได้ทีหลังที่ ตั้งค่า → เมาส์',
    'Back': 'ย้อนกลับ', 'Where are you starting?': 'คุณเริ่มจากระดับไหน?', 'New to aim training': 'เพิ่งเริ่มฝึกเอม', 'Bigger, slower targets (Easy) and a short guided routine.': 'เป้าใหญ่และช้ากว่า (ง่าย) พร้อมรูทีนสั้นๆ แนะนำทีละขั้น',
    'I play ranked': 'ฉันเล่นแรงก์', 'Normal difficulty and today’s routine, built around your weak spots.': 'ความยากระดับปกติและรูทีนวันนี้ที่ออกแบบจากจุดอ่อนของคุณ',
    'Aim training veteran': 'สายฝึกเอมมานาน', 'Normal difficulty. Start with the Aim Benchmark to get your rank.': 'ความยากระดับปกติ เริ่มด้วย Aim Benchmark เพื่อวัดแรงก์',
    'Explore first': 'ขอดูก่อน', 'START TRAINING': 'เริ่มฝึก', 'Experience': 'ประสบการณ์',
    'Help': 'ช่วยเหลือ', 'Keyboard shortcuts': 'ปุ่มลัดคีย์บอร์ด', 'Menu': 'เมนู', 'Play the selected scenario': 'เล่นฉากที่เลือก', 'Show this list': 'แสดงรายการนี้', 'Close a dialog': 'ปิดหน้าต่าง',
    'In a run': 'ระหว่างเล่น', 'Aim and shoot': 'เล็งและยิง', 'Move': 'เดิน', 'Jump': 'กระโดด', 'Restart the run': 'เริ่มรอบใหม่', 'Pause': 'หยุดชั่วคราว', 'Results': 'ผลลัพธ์',
    'Play again': 'เล่นอีกครั้ง', 'Next scenario in a playlist': 'ฉากถัดไปในเพลย์ลิสต์', 'Back to the menu': 'กลับเมนู', 'GOT IT': 'เข้าใจแล้ว', 'LET’S GO': 'ไปกันเลย', 'Mouse': 'เมาส์',
    'You can rerun setup any time from Settings → Account.': 'ตั้งค่าใหม่ได้ตลอดที่ ตั้งค่า → บัญชี',

    // ---- toasts
    'All stats cleared': 'ล้างสถิติทั้งหมดแล้ว', 'Crosshair imported': 'นำเข้าเป้าเล็งแล้ว', 'Name saved.': 'บันทึกชื่อแล้ว', 'Playlist deleted': 'ลบเพลย์ลิสต์แล้ว', 'Scenario deleted': 'ลบฉากแล้ว', 'Unpublished.': 'เลิกเผยแพร่แล้ว',
    'Result copied — paste it anywhere': 'คัดลอกผลลัพธ์แล้ว วางที่ไหนก็ได้', 'Saved. It is listed under Custom in Scenarios.': 'บันทึกแล้ว อยู่ในหมวด สร้างเอง ของหน้าฉากฝึก',
    'Scenario code copied. Send it to a friend to import.': 'คัดลอกโค้ดฉากแล้ว ส่งให้เพื่อนนำเข้าได้เลย', 'Scenario imported. Press Save to keep it.': 'นำเข้าฉากแล้ว กดบันทึกเพื่อเก็บไว้',
    'Sign-in link sent. Check your inbox.': 'ส่งลิงก์เข้าสู่ระบบแล้ว เช็กกล่องจดหมาย', 'Added to your scenarios. Find it under Custom.': 'เพิ่มในฉากของคุณแล้ว ดูได้ในหมวด สร้างเอง',
    'Add at least one scenario first.': 'เพิ่มอย่างน้อยหนึ่งฉากก่อน', 'You can keep up to 30 playlists.': 'เก็บเพลย์ลิสต์ได้สูงสุด 30 รายการ',
    'Could not lock the mouse — wait a second and click again': 'ล็อกเมาส์ไม่สำเร็จ รอสักครู่แล้วคลิกอีกครั้ง',
    'Couldn’t save that name. Try again.': 'บันทึกชื่อไม่สำเร็จ ลองอีกครั้ง', 'Couldn’t unpublish it. Try again.': 'เลิกเผยแพร่ไม่สำเร็จ ลองอีกครั้ง',
    'Already published. Unpublish it below to publish a new version.': 'เผยแพร่แล้ว เลิกเผยแพร่ด้านล่างก่อนเพื่อเผยแพร่เวอร์ชันใหม่',
    'Backup code copied. Paste it into the trainer on your other browser.': 'คัดลอกโค้ดสำรองแล้ว นำไปวางในเทรนเนอร์บนเบราว์เซอร์อื่น',
    'Too many sign-in emails. Wait a few minutes and try again.': 'ส่งอีเมลเข้าสู่ระบบบ่อยเกินไป รอสักครู่แล้วลองใหม่', 'Couldn’t send the link. Check the address and try again.': 'ส่งลิงก์ไม่สำเร็จ ตรวจอีเมลแล้วลองใหม่',
    'Use 2–20 letters, numbers, spaces, dots, dashes or underscores.': 'ใช้ตัวอักษร ตัวเลข ช่องว่าง จุด ขีด หรือขีดล่าง 2–20 ตัว',
  };

  // Scenario descriptions and tips (keyed by the English text in scenarios.js).
  Object.assign(TH, {
    'Scoped sensitivity multiplier': 'ตัวคูณเซนส์ตอนส่องกล้อง', 'Operator scope (right mouse)': 'กล้อง Operator (คลิกขวา)', 'Toggle': 'กดสลับ', 'Hold': 'กดค้าง',
    'Reaction': 'รีแอคชัน', 'Warm-up check': 'เช็กการวอร์มอัป', 'Today’s form': 'ฟอร์มวันนี้', 'of your usual': 'ของระดับปกติ', 'Plateau': 'ติดเพดาน',
    'Warmed up. You’re at your normal level: queue ranked.': 'วอร์มอัปพร้อมแล้ว คุณอยู่ในระดับปกติ ลงแรงก์ได้เลย',
    'Still cold. Run the playlist again, or keep your first ranked game calm.': 'ยังไม่ร้อน เล่นเพลย์ลิสต์อีกรอบ หรือเล่นเกมแรงก์แรกแบบใจเย็นๆ', 'Hold long angles with the Operator. Right-click to scope in (2.5× zoom): unscoped shots go wide. Keep the scope on the edge of a box and one-tap the bot as it peeks.': 'เฝ้ามุมไกลด้วย Operator คลิกขวาเพื่อส่องกล้อง (ซูม 2.5 เท่า) ยิงไม่ส่องกระสุนจะกระจาย วางกล้องไว้ที่ขอบกล่องแล้วยิงนัดเดียวตอนบอทโผล่',
    'Scope in with right-click and park your crosshair on the edge of a box at head height. Let the peek walk into it.': 'คลิกขวาส่องกล้อง แล้ววางเป้าไว้ที่ขอบกล่องระดับหัว ปล่อยให้ศัตรูเดินเข้ามาในเป้าเอง',
    'Six small targets on one wall. Click them as fast and accurately as you can — the classic static-clicking benchmark.': 'เป้าเล็กหกเป้าบนกำแพง คลิกให้เร็วและแม่นที่สุด ฉากวัดระดับคลิกเป้านิ่งแบบคลาสสิก',
    'Three targets on a 5×5 grid. Pure speed: find the rhythm and never stop clicking.': 'สามเป้าบนตาราง 5×5 เน้นความเร็วล้วนๆ หาจังหวะแล้วคลิกไม่หยุด',
    'Six targets appear at once. Clear the whole wave and a new one spawns. Plan your path.': 'หกเป้าโผล่พร้อมกัน เคลียร์ให้หมดแล้วชุดใหม่จะเกิด วางแผนเส้นทางให้ดี',
    'Three targets spread across a very wide wall. Big flicks with full control on the stop.': 'สามเป้ากระจายบนกำแพงกว้างมาก สะบัดไกลแต่ต้องหยุดให้นิ่ง',
    'Alternates between a center target and a random one. Flick out, flick back.': 'สลับระหว่างเป้ากลางจอกับเป้าสุ่ม สะบัดออก แล้วสะบัดกลับ',
    'Tiny targets that spawn close to the last one. Small, controlled micro-adjustments — think head-level corrections.': 'เป้าจิ๋วที่เกิดใกล้เป้าก่อนหน้า ปรับเล็กๆ อย่างควบคุมได้ เหมือนการแก้เป้าเล็งระดับหัว',
    'Head-sized targets that only spawn at head height across a wide arc. Flick sideways with your crosshair already at the right height.': 'เป้าขนาดหัวที่เกิดเฉพาะระดับหัวบนแนวโค้งกว้าง สะบัดด้านข้างโดยให้เป้าเล็งอยู่ที่ความสูงที่ถูกต้องอยู่แล้ว',
    'Two tiny targets close together near the centre. Fast, small corrections between them.': 'เป้าจิ๋วสองเป้าอยู่ใกล้กันกลางจอ แก้เป้าเล็กๆ อย่างรวดเร็วระหว่างสองเป้า',
    'Two still bots far down the range with tiny heads. Slow down, settle, and tap the head.': 'บอทนิ่งสองตัวอยู่ไกลสุดสนาม หัวเล็กมาก ช้าลง นิ่งไว้ แล้วแท็ปหัว',
    'Five small targets drift across a wall and bounce off its edges. Read the motion, then click.': 'เป้าเล็กห้าเป้าลอยไปมาบนกำแพงและเด้งที่ขอบ อ่านการเคลื่อนที่แล้วค่อยคลิก',
    'Four tiny, faster bouncing targets. Precision on the move.': 'เป้าจิ๋วสี่เป้าเด้งเร็วขึ้น ความแม่นบนเป้าเคลื่อนที่',
    'Targets launch off the floor and arc through the air. Hit them before they land.': 'เป้าพุ่งขึ้นจากพื้นเป็นวิถีโค้ง ยิงให้โดนก่อนตกถึงพื้น',
    'Targets float around the whole room, behind you included. Turn, find, click.': 'เป้าลอยไปทั่วห้อง รวมถึงข้างหลังคุณ หัน หา คลิก',
    'Humanoid bots strafing A-D at Valorant run speed. Vandal damage: headshot one-taps, four body shots to kill. Keep your crosshair at head level.': 'บอทรูปคนสเตรฟ A-D ด้วยความเร็ววิ่งของ Valorant ดาเมจ Vandal: เฮดช็อตนัดเดียวตาย ยิงตัวสี่นัด วางเป้าเล็งไว้ระดับหัว',
    'Strafing bots and a Sheriff: 159 to the head, 55 to the body, four shots a second. Only headshots kill fast.': 'บอทสเตรฟกับ Sheriff: หัว 159 ตัว 55 ยิงได้สี่นัดต่อวินาที มีแค่เฮดช็อตที่ฆ่าได้ไว',
    'Two bots spread wide across the range. The Operator kills with any hit but fires only every 1.5 seconds, so make every shot count.': 'บอทสองตัวกระจายกว้างทั่วสนาม Operator โดนตรงไหนก็ตาย แต่ยิงได้ทุก 1.5 วินาที ทุกนัดต้องคุ้ม',
    'Bots strafe hard at close range, like a rushing duelist. Fast tracking into one-taps.': 'บอทสเตรฟแรงในระยะประชิดเหมือนดูเอลลิสต์บุก แทร็กเร็วแล้ววันแท็ป',
    'Strafe left and right with A and D while bots appear. Stop by tapping the opposite key, then shoot: shots fired on the move go wide, and clean stop-then-shoot kills earn a bonus.': 'สเตรฟซ้ายขวาด้วย A และ D ขณะบอทโผล่ หยุดด้วยการแตะปุ่มทิศตรงข้ามแล้วค่อยยิง ยิงขณะเดินจะกระจาย ส่วนการหยุดแล้วยิงตายได้โบนัส',
    'Keep strafing with A and D. To shoot, tap the opposite key to stop, then click.': 'สเตรฟด้วย A และ D ต่อไป จะยิงให้แตะปุ่มทิศตรงข้ามเพื่อหยุด แล้วคลิก',
    'One target at a time that vanishes after 0.8 s. React, flick, click.': 'ทีละหนึ่งเป้า หายไปหลัง 0.8 วินาที ตอบสนอง สะบัด คลิก',
    'Bots peek out briefly at head height. Hold your crosshair placement and tap the head before they hide.': 'บอทโผล่ออกมาสั้นๆ ที่ระดับหัว วางเป้าเล็งไว้แล้วแท็ปหัวก่อนมันหลบ',
    'Bots sprint in from the edge of the range and vanish after 1.3 seconds. Catch the swing before it gets away.': 'บอทวิ่งเข้ามาจากขอบสนามและหายไปหลัง 1.3 วินาที จับให้ทันก่อนมันหนี',
    'Bots show for under half a second, like someone jiggle-peeking an angle. Hold head height and react.': 'บอทโผล่ไม่ถึงครึ่งวินาที เหมือนคนจิ๊กเกิลพีค ล็อกระดับหัวไว้แล้วตอบสนอง',
    'Tiny far-away targets pop up one at a time and vanish after 1.6 seconds. Spot them, then flick.': 'เป้าจิ๋วระยะไกลโผล่ทีละเป้าและหายหลัง 1.6 วินาที มองให้เห็นแล้วสะบัด',
    'Bots swing out from behind cover at head height. Hold your crosshair on the edge they peek from: you score more the closer it already was when they appeared.': 'บอทโผล่ออกมาจากหลังที่กำบังที่ระดับหัว วางเป้าเล็งไว้ที่ขอบที่มันจะโผล่ ยิ่งเป้าเล็งอยู่ใกล้ตอนมันโผล่ ยิ่งได้คะแนนมาก',
    'Hold your crosshair on the edge of a box at head height. Bots peek from behind cover.': 'วางเป้าเล็งไว้ที่ขอบกล่องระดับหัว บอทจะโผล่จากหลังที่กำบัง',
    'Five covers at different depths, including close off-angles. Check each angle with your crosshair; bots only stay out for 1.2 seconds.': 'ที่กำบังห้าจุดในระยะต่างกัน รวมถึงมุมแปลกระยะใกล้ เช็กแต่ละมุมด้วยเป้าเล็ง บอทอยู่ข้างนอกแค่ 1.2 วินาที',
    'Five covers this time, some of them close. Keep your crosshair at head height and check the angles.': 'รอบนี้มีที่กำบังห้าจุด บางจุดอยู่ใกล้ วางเป้าเล็งระดับหัวแล้วเช็กมุม',
    'Like Valorant’s range test: 30 bots appear one at a time at different distances and vanish after 1 second. Your result is how many you eliminate out of 30: 20+ is good, 25+ is pro level.': 'เหมือนแบบทดสอบในสนามฝึกของ Valorant: บอท 30 ตัวโผล่ทีละตัวในระยะต่างกันและหายหลัง 1 วินาที ผลคือจำนวนที่กำจัดได้จาก 30 ตัว ได้ 20+ คือดี 25+ คือระดับโปร',
    'A sphere strafes smoothly with gentle vertical drift. Hold fire and stay glued to it.': 'ลูกกลมสเตรฟอย่างนุ่มนวลและลอยขึ้นลงเล็กน้อย กดยิงค้างแล้วตามให้ติด',
    'A bot strafes long distances at close range. Fast horizontal tracking with clean direction changes.': 'บอทสเตรฟระยะยาวในระยะใกล้ แทร็กแนวนอนเร็วๆ และเปลี่ยนทิศให้เนียน',
    'A target floats through the air, changing direction in all three dimensions.': 'เป้าลอยกลางอากาศ เปลี่ยนทิศทางได้ทั้งสามมิติ',
    'A bot runs around the floor in front of you, closing and opening distance.': 'บอทวิ่งไปมาบนพื้นข้างหน้าคุณ ทั้งเข้าใกล้และถอยห่าง',
    'A small sphere orbits around you at close range with erratic speed changes. Reactive tracking.': 'ลูกกลมเล็กโคจรรอบตัวคุณในระยะใกล้ ความเร็วเปลี่ยนแบบคาดเดายาก แทร็กกิ้งแบบรีแอคทีฟ',
    'A sphere that mostly moves up and down. Vertical tracking is the weak spot for most players.': 'ลูกกลมที่ขยับขึ้นลงเป็นหลัก การแทร็กแนวตั้งคือจุดอ่อนของผู้เล่นส่วนใหญ่',
    'A small sphere orbits close around you, faster than Whisphere but with smoother turns. Keep the beam on it.': 'ลูกกลมเล็กโคจรรอบตัวคุณในระยะใกล้ เร็วกว่า Whisphere แต่เลี้ยวนุ่มกว่า เล็งลำแสงให้ติด',
    'Hold fire on a bot 12 m away with a Vandal-style spray (25 rounds, then a 2.5 s reload). The spray climbs, then drifts sideways: pull down and against the drift to keep bullets on the head.': 'กดยิงค้างใส่บอทระยะ 12 เมตรด้วยสเปรย์แบบ Vandal (25 นัด แล้วรีโหลด 2.5 วินาที) สเปรย์จะดีดขึ้นแล้วส่ายไปด้านข้าง ลากเมาส์ลงและสวนทางการส่ายเพื่อให้กระสุนอยู่ที่หัว',
    'Hold fire and pull your mouse down as the spray climbs. The pattern is Vandal-style, not an exact copy.': 'กดยิงค้างแล้วลากเมาส์ลงตามที่สเปรย์ดีดขึ้น แพทเทิร์นคล้าย Vandal แต่ไม่ได้เหมือนเป๊ะ',
    'Three strafing targets with health. Melt one, snap to the next — beam weapon.': 'สามเป้าสเตรฟที่มีเลือด ละลายเป้าหนึ่งแล้วสะบัดไปเป้าถัดไป ใช้อาวุธลำแสง',
    'Three bots strafing at different distances. Track each one down, then switch.': 'บอทสามตัวสเตรฟในระยะต่างกัน แทร็กจนตายทีละตัวแล้วสลับ',
    'Moving targets that take three clicks each. Stay on target for the follow-up shots, then switch.': 'เป้าเคลื่อนที่ที่ต้องคลิกสามครั้งต่อเป้า อยู่บนเป้าให้ได้สำหรับนัดตาม แล้วค่อยสลับ',
    'Three bots strafing at mid range. Hold fire with a Phantom-rate spray (11 rounds a second) and keep it on the heads as you switch.': 'บอทสามตัวสเตรฟในระยะกลาง กดยิงค้างด้วยอัตรายิงแบบ Phantom (11 นัดต่อวินาที) และให้อยู่ที่หัวตอนสลับเป้า',
    'Five bots spread across the range at different depths. One-tap the whole squad before the next wave spawns.': 'บอทห้าตัวกระจายทั่วสนามในระยะต่างกัน วันแท็ปทั้งทีมก่อนชุดถัดไปจะเกิด',
    'Three bots strafing slowly. Spray one down, then drag the spray onto the next without letting go; the recoil keeps climbing as you transfer.': 'บอทสามตัวสเตรฟช้าๆ สเปรย์ตัวหนึ่งจนตาย แล้วลากสเปรย์ไปตัวถัดไปโดยไม่ปล่อยเมาส์ แรงดีดจะยังดีดขึ้นต่อตอนย้ายเป้า',
    'Keep holding fire between bots, and keep pulling down while you move to the next one.': 'กดยิงค้างไว้ระหว่างเปลี่ยนบอท และลากเมาส์ลงต่อขณะย้ายไปตัวถัดไป',
  });

  const relTH = (s) => s.replace(/^(\d+)m ago$/, '$1 นาทีที่แล้ว').replace(/^(\d+)h ago$/, '$1 ชั่วโมงที่แล้ว').replace(/^(\d+)d ago$/, '$1 วันที่แล้ว').replace(/^just now$/, 'เมื่อสักครู่');
  const N = '([\\d,.]+)';
  const RX = (src, flags) => new RegExp('^' + src + '$', flags);
  const TH_RX = [
    [RX('Almost there\\. Play one more round of (.+) first\\.'), 'ใกล้แล้ว เล่น $1 อีกรอบก่อน'],
    [RX(`Your last 10 runs average ${N}, about the same as the 10 before \\(${N}\\), and your PB is ${N} runs old\\. A plateau usually means one weak skill is holding you back: spend a few days on (\\w+) scenarios or play this one on Hard, then come back\\.`),
      (m, a, b, n, c) => `10 รอบล่าสุดเฉลี่ย ${a} ใกล้เคียงกับ 10 รอบก่อนหน้า (${b}) และสถิติของคุณทำไว้ตั้งแต่ ${n} รอบที่แล้ว การติดเพดานมักเกิดจากทักษะด้านใดด้านหนึ่งที่ยังอ่อน ลองฝึกฉากหมวด ${c === 'another' ? 'อื่น' : cat(c)} สักสองสามวัน หรือเล่นฉากนี้แบบยาก แล้วค่อยกลับมา`],
    [RX(`${N} scenarios?`), '$1 ฉาก'], [RX(`${N} min`), '$1 นาที'], [RX(`${N} s`), '$1 วินาที'], [RX(`${N}s`), '$1 วิ'],
    [RX(`${N} targets?`), '$1 เป้า'], [RX(`${N} bots?`), '$1 บอท'], [RX(`${N} HP`), '$1 HP'], [RX(`${N}s lifetime`), 'อยู่ได้ $1 วิ'],
    [RX(`${N} hits?`), '$1 นัด'], [RX(`${N} m`), '$1 ม.'], [RX(`${N} m/s`), '$1 ม./วิ'], [RX(`${N} cm`), '$1 ซม.'], [RX(`${N} hours total`), 'รวม $1 ชั่วโมง'],
    [RX(`Score ${N} to reach (\\w+)`), 'ทำคะแนน $1 เพื่อขึ้น $2'], [RX(`${N} more to (\\w+)`), 'อีก $1 ถึง $2'], [RX(`${N} to (\\w+)`), 'อีก $1 ถึง $2'],
    [RX(`Rank targets · ${N}s`), 'เป้าหมายแรงก์ · $1 วิ'], [RX('Daily Challenge · (.+)'), 'ภารกิจประจำวัน · $1'],
    [RX('Same targets for everyone today, so scores are directly comparable\\. New challenge in (.+)\\.'), 'วันนี้ทุกคนเจอเป้าชุดเดียวกัน คะแนนจึงเทียบกันได้ตรงๆ ภารกิจใหม่ในอีก $1'],
    [RX(`${N} / ${N} min`), '$1 / $2 นาที'], [RX(`daily goal · ${N}-day streak`), 'เป้ารายวัน · ต่อเนื่อง $1 วัน'], [RX(`daily goal done · ${N}-day streak`), 'ครบเป้ารายวัน · ต่อเนื่อง $1 วัน'],
    [RX('daily goal done · no streak yet'), 'ครบเป้ารายวัน · ยังไม่มีสถิติต่อเนื่อง'],
    [RX(`Lv ${N}`), 'เลเวล $1'], [RX(`Level ${N}`), 'เลเวล $1'], [RX(`Level ${N} · Level up!`), 'เลเวล $1 · เลเวลอัป!'], [RX(`${N} XP to level ${N}`), 'อีก $1 XP ถึงเลเวล $2'],
    [RX(`${N} / ${N} XP to level ${N}`), '$1 / $2 XP ถึงเลเวล $3'],
    [RX(`${N} plays?`), 'เล่น $1 ครั้ง'], [RX(`${N} days?`), '$1 วัน'], [RX(`last ${N} runs`), '$1 รอบล่าสุด'], [RX(`${N} scenarios? played`), 'เล่นแล้ว $1 ฉาก'],
    [RX(`Progress to (\\w+)`), 'ความคืบหน้าสู่ $1'], [RX(`Step ${N} of 3`), 'ขั้นที่ $1 จาก 3'], [RX(`per 360° turn · eDPI ${N}`), 'ต่อการหมุน 360° · eDPI $1'],
    [RX(`Today’s routine · about ${N} min`), 'รูทีนวันนี้ · ประมาณ $1 นาที'],
    [RX('Focus: (\\w+)( \\(not trained yet\\))?'), (m, c, n) => `โฟกัส: ${cat(c)}${n ? ' (ยังไม่เคยฝึก)' : ''}`],
    [RX('Built from your stats: an easy warm-up, crosshair placement, extra time on your weakest categories \\((\\w+) and (\\w+)\\), then a counter-strafe finisher\\. Short daily sessions beat long ones\\.'),
      (m, a, b) => `สร้างจากสถิติของคุณ: วอร์มอัปง่ายๆ ฝึกวางเป้าเล็ง เพิ่มเวลาให้หมวดที่อ่อนที่สุด (${cat(a)} และ ${cat(b)}) แล้วปิดท้ายด้วยเคาน์เตอร์สเตรฟ ฝึกสั้นๆ ทุกวันดีกว่าฝึกนานๆ`],
    [RX(`Global rank #${N}`), 'อันดับโลก #$1'], [RX(`of ${N} · best ${N}`), 'จาก $1 คน · ดีที่สุด $2'],
    [RX(`Your best: #${N}`), 'ดีที่สุดของคุณ: #$1'], [RX(`of ${N} · ${N}( · outside the top 50)?`), (m, a, b, o) => `จาก ${a} คน · ${b}${o ? ' · อยู่นอกท็อป 50' : ''}`],
    [RX('You appear as “(.+)”\\.'), 'คุณแสดงเป็น “$1”'], [RX('by (.+)'), 'โดย $1'],
    [RX(`· ${N} plays? · (.+)`), (m, n, t) => `· เล่น ${n} ครั้ง · ${relTH(t)}`], [RX('(\\d+[mhd]) ago'), (m) => relTH(m)],
    [RX(`\\+${N} over your previous best`), '+$1 จากสถิติเดิม'], [RX(`${N} below your PB of ${N}`), 'ต่ำกว่าสถิติ $2 อยู่ $1'], [RX(`Matched your PB of ${N}`), 'เท่ากับสถิติ $1'],
    [RX(`avg \\(last 10\\) ${N}( · [+-]?${N}%)?`), (m, a, b) => `เฉลี่ย (10 ล่าสุด) ${a}${b || ''}`],
    [RX(`PB ${N}( · (\\w+))?`), 'สถิติ $1$2'], [RX(`Play (.+)`), 'เล่น $1'],
    [RX(`${N}s left · score ${N}`), 'เหลือ $1 วิ · คะแนน $2'], [RX(`Freeplay · ${N}× speed · Esc for options`), 'ฝึกอิสระ · ความเร็ว $1× · กด Esc เพื่อตั้งค่า'],
    [RX(`Freeplay · ${N}s · score ${N} · nothing is saved`), 'ฝึกอิสระ · $1 วิ · คะแนน $2 · ไม่มีการบันทึก'],
    [RX('(\\w+): ' + N + ' min'), (m, c, n) => `${cat(c)}: ${n} นาที`],
    [RX('Daily goal: (\\d+) minutes\\. Change it in Settings → Game\\.'), 'เป้ารายวัน: $1 นาที เปลี่ยนได้ที่ ตั้งค่า → เกม'],
    [RX(`${N} more runs?`), 'อีก $1 รอบ'],
    [RX('(.+) · (Easy|Normal|Hard|Adaptive)'), (m, n, d) => `${n} · ${{ Easy: 'ง่าย', Normal: 'ปกติ', Hard: 'ยาก', Adaptive: 'ปรับอัตโนมัติ' }[d]}`],
    // the editor's auto-written description
    [RX(String.raw`${N} (tiny |small |large )?(targets?|bots?) (on a wall|across a wide arc|all around you|on the ground|on a grid|close to the last one \(micro-flicks\)), (standing still|strafing at up to ${N} m/s|bouncing at up to ${N} m/s|floating at up to ${N} m/s)\. ([^,.]+(?: \([^)]*\))?)(, endless \(score = damage\)|, ${N} HP each|, ${N} hits to kill)?\.( Each one vanishes after ${N} s\.)?`),
      (m, n, size, kind, where, how, s1, s2, s3, weapon, tough, hp, hits, life, lifeS) => {
        const sz = { 'tiny ': 'จิ๋ว', 'small ': 'เล็ก', 'large ': 'ใหญ่' }[size || ''] || '';
        const k = /bot/.test(kind) ? `บอท ${n} ตัว` : `เป้า${sz} ${n} เป้า`;
        const w = { 'on a wall': 'บนกำแพง', 'across a wide arc': 'บนแนวโค้งกว้าง', 'all around you': 'รอบตัวคุณ', 'on the ground': 'บนพื้น', 'on a grid': 'บนตาราง', 'close to the last one (micro-flicks)': 'ใกล้เป้าก่อนหน้า (ไมโครฟลิก)' }[where];
        const sp = s1 || s2 || s3;
        const hw = how === 'standing still' ? 'อยู่กับที่' : /^strafing/.test(how) ? `สเตรฟเร็วสุด ${sp} ม./วิ` : /^bouncing/.test(how) ? `เด้งเร็วสุด ${sp} ม./วิ` : `ลอยเร็วสุด ${sp} ม./วิ`;
        const t = !tough ? '' : /endless/.test(tough) ? ' ไม่มีวันตาย (คะแนน = ดาเมจ)' : hp ? ` เลือด ${hp} HP ต่อเป้า` : ` ยิง ${hits} นัดถึงตาย`;
        return `${k}${w === undefined ? '' : w} ${hw} · ${weapon}${t}${life ? ` แต่ละเป้าหายไปหลัง ${lifeS} วินาที` : ''}`.replace(/\s+/g, ' ');
      }],
    [RX(String.raw`Bots peek out from behind (\d+) boxes at ([\d.]+) m/s and stay out for ([\d.]+) s\. Pre-aim the edges at head height: the closer your crosshair already is, the more each kill scores\. (.+)\.`),
      'บอทโผล่จากหลังกล่อง $1 ใบด้วยความเร็ว $2 ม./วิ และอยู่ข้างนอก $3 วินาที พรีเอมที่ขอบระดับหัว ยิ่งเป้าเล็งอยู่ใกล้ ยิ่งได้คะแนนมาก · $4'],
    // insight bodies with numbers
    [RX(`${N}% of the misses you made mid-flick stopped short\\. Commit to the full flick, then micro-adjust\\.`), '$1% ของการพลาดระหว่างสะบัดคือสะบัดไม่ถึงเป้า สะบัดให้สุดก่อนแล้วค่อยปรับเล็กน้อย'],
    [RX(`${N}% of the misses you made mid-flick went past the target\\. Slow the end of each flick and let the crosshair settle\\.`), '$1% ของการพลาดระหว่างสะบัดคือสะบัดเลยเป้า ผ่อนช่วงท้ายของการสะบัดแล้วให้เป้าเล็งนิ่งก่อน'],
    [RX(`${N}% of misses came with the crosshair almost still, so the click came just before or after you were on target\\. Work on click timing\\.`), '$1% ของการพลาดเกิดตอนเป้าเล็งเกือบนิ่ง แปลว่าคลิกก่อนหรือหลังอยู่บนเป้าเล็กน้อย ฝึกจังหวะการคลิก'],
    [RX(`${N}% of your hits were headshots\\.`), '$1% ของนัดที่โดนเป็นเฮดช็อต'],
    [RX(`${N}% of your later rounds still landed\\. Your recoil control holds up through the magazine\\.`), 'นัดหลังๆ ยังโดน $1% คุมแรงดีดได้ตลอดแม็ก'],
    [RX(`${N}% of your shots were fired while moving, and moving shots go wide with Valorant guns\\. Stop first: tap the opposite key \\(counter-strafe\\), then shoot\\.`), '$1% ของนัดยิงออกไปขณะเดิน ปืน Valorant จะกระจายตอนเดิน หยุดก่อน: แตะปุ่มทิศตรงข้าม (เคาน์เตอร์สเตรฟ) แล้วค่อยยิง'],
    [RX(`${N}% accuracy\\. You can afford to push for more speed\\.`), 'แม่น $1% ลองเร่งความเร็วขึ้นได้อีก'],
    [RX(`${N}% of beam ticks hit\\. Try a harder tracking scenario\\.`), 'ลำแสงโดน $1% ลองฉากแทร็กกิ้งที่ยากขึ้น'],
    [RX(`${N} shots came from a clean stop right after moving\\. That is exactly the habit that wins peeks\\.`), 'มี $1 นัดที่ยิงหลังหยุดเดินได้เนียน นี่คือนิสัยที่ชนะการพีค'],
    [RX(`${N} targets vanished before you hit them\\. Start moving sooner and refine on the way\\.`), 'มี $1 เป้าที่หายไปก่อนคุณยิงโดน เริ่มขยับให้เร็วขึ้นแล้วค่อยปรับระหว่างทาง'],
    [RX(`Accuracy was ${N}%\\. Confirm you are on target before clicking; a miss costs more time than a short pause\\.`), 'ความแม่น $1% ให้แน่ใจว่าอยู่บนเป้าก่อนคลิก ยิงพลาดเสียเวลามากกว่ารอนิดเดียว'],
    [RX(`Adaptive mode got up to ×${N} difficulty\\. Normal is ×1\\.00\\.`), 'โหมดปรับอัตโนมัติขึ้นไปถึงความยาก ×$1 (ปกติคือ ×1.00)'],
    [RX(`Enemies appeared ${N}° to the side of your crosshair on average\\. Pre-aim the edge they peek from, not the middle of the wall\\.`), 'ศัตรูโผล่ห่างจากเป้าเล็งด้านข้างเฉลี่ย $1° พรีเอมที่ขอบที่ศัตรูจะโผล่ ไม่ใช่กลางกำแพง'],
    [RX(`Enemies appeared only ${N}° from your crosshair on average, so most fights needed almost no flick\\.`), 'ศัตรูโผล่ห่างจากเป้าเล็งเฉลี่ยแค่ $1° การดวลส่วนใหญ่แทบไม่ต้องสะบัดเลย'],
    [RX(`Only ${N}% of hits were headshots\\. Keep your crosshair at head height so the first shot is a one-tap\\.`), 'มีเพียง $1% ที่เป็นเฮดช็อต วางเป้าเล็งที่ระดับหัวเพื่อให้นัดแรกเป็นวันแท็ป'],
    [RX(`Only ${N}% of beam ticks hit\\. Slow down and follow the centre of the target\\.`), 'ลำแสงโดนแค่ $1% ช้าลงแล้วตามที่กลางเป้า'],
    [RX(`When enemies appeared, your crosshair sat ${N}° above their heads on average\\. Lower it to head height\\.`), 'ตอนศัตรูโผล่ เป้าเล็งของคุณอยู่สูงกว่าหัวเฉลี่ย $1° ลดลงมาที่ระดับหัว'],
    [RX(`When enemies appeared, your crosshair sat ${N}° below their heads on average\\. Keep it at head height so a peek becomes a one-tap\\.`), 'ตอนศัตรูโผล่ เป้าเล็งของคุณอยู่ต่ำกว่าหัวเฉลี่ย $1° วางไว้ที่ระดับหัวเพื่อให้การพีคกลายเป็นวันแท็ป'],
    [RX(`When you were off target you had overtaken it ${N}% of the time\\. Ease off after it changes direction instead of over-correcting\\.`), 'ตอนหลุดเป้า คุณแซงหน้าเป้า $1% ของเวลา ผ่อนลงหลังเป้าเปลี่ยนทิศแทนการแก้เกิน'],
    [RX(`When you were off target you were behind it ${N}% of the time\\. React to direction changes sooner and match its speed\\.`), 'ตอนหลุดเป้า คุณตามหลังเป้า $1% ของเวลา ตอบสนองต่อการเปลี่ยนทิศให้เร็วขึ้นและขยับให้เร็วเท่าเป้า'],
    [RX(`You started moving toward new targets in ${N} ms on average\\.`), 'คุณเริ่มขยับไปหาเป้าใหม่ในเวลาเฉลี่ย $1 มิลลิวินาที'],
    [RX(`You took ${N} ms on average to start moving toward a new target\\. Relax your grip and keep your eyes on the whole screen, not on the crosshair\\.`), 'คุณใช้เวลาเฉลี่ย $1 มิลลิวินาทีก่อนเริ่มขยับไปหาเป้าใหม่ ผ่อนมือที่จับเมาส์ และมองทั้งจอ ไม่ใช่แค่เป้าเล็ง'],
    [RX(`Your crosshair moved with the target \\(${N}% speed match\\)\\.`), 'เป้าเล็งของคุณขยับไปพร้อมเป้า (ความเร็วตรงกัน $1%)'],
    [RX(`Your crosshair speed matched the target only ${N}% of the way\\. Move at the target’s pace instead of catching up in bursts; smooth beats fast\\.`), 'ความเร็วเป้าเล็งตรงกับเป้าแค่ $1% ขยับตามจังหวะของเป้าแทนการไล่ตามเป็นช่วงๆ นิ่งดีกว่าเร็ว'],
    [RX(`Your first four rounds hit ${N}% but later rounds only ${N}%\\. Pull down harder as the spray climbs, and counter the sideways drift\\.`), 'สี่นัดแรกโดน $1% แต่นัดหลังๆ โดนแค่ $2% ลากลงแรงขึ้นตามที่สเปรย์ดีด และสวนการส่ายด้านข้าง'],
    [RX('Your last 3 runs were all below your usual average\\. Take a 10-minute break or stop for today, because tired practice builds sloppy habits\\.'), 'สามรอบล่าสุดต่ำกว่าค่าเฉลี่ยปกติทั้งหมด พักสัก 10 นาทีหรือพอแค่นี้สำหรับวันนี้ เพราะฝึกตอนล้าจะสร้างนิสัยที่ไม่ดี'],
    [RX(`${N} minutes this session`), 'เซสชันนี้ $1 นาที'],
    // toasts with values
    [RX(`Added your best scores to ${N} leaderboards?\\.`), 'เพิ่มคะแนนที่ดีที่สุดลงตารางอันดับ $1 ตารางแล้ว'], [RX(`Level up! You reached level ${N}\\.`), 'เลเวลอัป! คุณถึงเลเวล $1 แล้ว'],
    [RX(`Daily goal reached: ${N} minutes today\\. Nice work\\.`), 'ครบเป้ารายวันแล้ว: วันนี้ $1 นาที เยี่ยมมาก'], [RX('Published “(.+)” to the community\\.'), 'เผยแพร่ “$1” สู่คอมมูนิตี้แล้ว'],
    [RX('Saved “(.+)”'), 'บันทึก “$1” แล้ว'], [RX('Added (.+) to favorites'), 'เพิ่ม $1 ในรายการโปรดแล้ว'], [RX('Removed (.+) from favorites'), 'นำ $1 ออกจากรายการโปรดแล้ว'],
  ];

  const DICTS = { th: { map: TH, rx: TH_RX } };
  const LANGS = { en: 'English', th: 'ไทย' };
  let lang = 'en';
  const SKIP = /^(SCRIPT|STYLE|TEXTAREA|KBD|CODE)$/;
  const ATTRS = ['placeholder', 'title', 'aria-label'];
  const textRec = new WeakMap(), attrRec = new WeakMap();

  function translate(s) {
    const d = DICTS[lang];
    if (!d) return null;
    if (Object.prototype.hasOwnProperty.call(d.map, s)) return d.map[s];
    for (const [rx, rep] of d.rx) if (rx.test(s)) return s.replace(rx, rep);
    return null;
  }
  function doText(n) {
    const p = n.parentNode;
    if (!p || p.nodeType !== 1 || SKIP.test(p.nodeName) || (p.closest && p.closest('[translate="no"]'))) return;
    const cur = n.nodeValue;
    let rec = textRec.get(n);
    if (!rec || cur !== rec.out) rec = { en: cur, out: cur };   // the game changed it: new English source
    const t = rec.en.trim();
    let out = rec.en;
    if (lang !== 'en' && t && /[A-Za-z]/.test(t)) { const x = translate(t); if (x != null) out = rec.en.replace(t, x); }
    rec.out = out;
    textRec.set(n, rec);
    if (cur !== out) n.nodeValue = out;
  }
  function doAttrs(el) {
    if (!el.getAttribute) return;
    let recs = attrRec.get(el);
    for (const a of ATTRS) {
      const cur = el.getAttribute(a);
      if (cur == null) continue;
      if (!recs) { recs = {}; attrRec.set(el, recs); }
      let rec = recs[a];
      if (!rec || cur !== rec.out) rec = { en: cur, out: cur };
      let out = rec.en;
      if (lang !== 'en' && /[A-Za-z]/.test(out)) { const x = translate(out.trim()); if (x != null) out = x; }
      rec.out = out; recs[a] = rec;
      if (cur !== out) el.setAttribute(a, out);
    }
  }
  function walk(root) {
    if (root.nodeType === 3) { doText(root); return; }
    if (root.nodeType !== 1 || SKIP.test(root.nodeName)) return;
    doAttrs(root);
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    let n;
    while ((n = w.nextNode())) { if (n.nodeType === 3) doText(n); else doAttrs(n); }
  }
  let obs = null;
  function setLang(l) {
    lang = LANGS[l] ? l : 'en';
    document.documentElement.lang = lang;
    walk(document.body);
    if (!obs) {
      obs = new MutationObserver((muts) => {
        for (const m of muts) {
          if (m.type === 'characterData') doText(m.target);
          else if (m.type === 'attributes') doAttrs(m.target);
          else m.addedNodes.forEach(walk);
        }
      });
      obs.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    }
  }
  window.vatI18n = { setLang, get lang() { return lang; }, LANGS, t: (s) => (lang === 'en' ? s : translate(s) || s) };
})();
