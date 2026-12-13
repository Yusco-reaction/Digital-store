-- Digital Soko (Ibnstore) - Idempotent Catalog Seed Migration
-- Seeds initial categories, creators, products, comments, posts, carousel slides, and public site settings.
-- Does NOT store any plaintext passwords or secrets.

INSERT INTO public.categories (id, name, slug, sort_order) VALUES
  ('ebooks-pdfs', 'E-books & PDFs', 'e-books-pdfs', 1),
  ('videos', 'Videos', 'videos', 2),
  ('templates', 'Templates', 'templates', 3),
  ('courses', 'Courses', 'courses', 4),
  ('package', 'Package', 'package', 5),
  ('games', 'Games', 'games', 6),
  ('course', 'Course', 'course', 7),
  ('prompt', 'Prompt', 'prompt', 8),
  ('program', 'Program', 'program', 9),
  ('other', 'Other', 'other', 10)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.creators (handle, name, tagline, bio, initials, accent_color, verified, followers_count, status) VALUES
  ('bigdreamwriter', 'Big Dream Writer Consult', 'Academic Research, Plagiarism & AI Verification Reports', 'Fast, confidential, and accurate Turnitin plagiarism checks, AI detection reports, and academic editing for university students and researchers across East Africa.', 'BD', '#7A1424', true, 184, 'approved'),
  ('ustadhimaalim', 'Ustadhi Maalim', 'Classical Spiritual Literature & Swahili E-books', 'Curated translations and classical Islamic & Swahili spiritual manuscripts formatted cleanly for mobile and desktop reading.', 'UM', '#047857', true, 312, 'approved'),
  ('ubunifupocket', 'Ubunifupocket', 'Professional Graphic Designer | Logo & Poster Design | Creative Digital Solutions', 'Professional Graphic Designer | Logo & Poster Design | Creative Digital Solutions | Turning Ideas into Visual Masterpieces right from your smartphone.', 'UP', '#7A1424', true, 428, 'approved'),
  ('cybernest', 'Cyber Nest', 'Python Automation, Telegram Bots & Swahili Coding Courses', 'Jifunze kutengeneza Telegram Bots, APIs, na automation scripts kwa Python kwa Kiswahili rahisi kuanzia sifuri.', 'CN', '#0284C7', true, 276, 'approved'),
  ('joelnanauka', 'Joel Arthur Nanauka', 'Business Growth, Personal Finance & Sales Strategy Books', 'Author and business coach helping entrepreneurs master sales strategies, productivity, and financial independence across Tanzania and East Africa.', 'JN', '#D97706', true, 890, 'approved'),
  ('ibnrashidy', 'Ibn rashidy', 'Admin · Official Ibnstore Creator & Curated Digital Resources', 'Ibnstore Administrator sharing practical mobile tools, AI animation workflows, YouTube monetization guides, Android app development courses, and curated digital packages.', 'IR', '#7A1424', true, 1240, 'approved'),
  ('robymedia', 'ROBY MEDIA', 'AI Video Ads, Social Media Marketing & Content Creation', 'Teaching creators and businesses how to craft high-converting AI ads, video scripts, and digital marketing campaigns.', 'RM', '#7C3AED', true, 510, 'approved'),
  ('kiongozitech', 'Kiongozi Tech Labs', 'Notion Templates & Small Business Bookkeeping Systems', 'Applying to sell Swahili & English bookkeeping spreadsheets and Chama management templates for East African founders.', 'KT', '#0F766E', false, 12, 'pending'),
  ('zaradesigns', 'Zara Creative Studio', 'Wedding Invitation & Event Poster Templates', 'Dar es Salaam designer creating editable Canva & CorelDraw event templates.', 'ZC', '#BE185D', false, 8, 'pending')
ON CONFLICT (handle) DO NOTHING;

INSERT INTO public.products (
  id, title, category, kind, price_tzs, negotiable, is_free, status, cta_label,
  short_description, full_description, file_info, creator_handle, views, trending_rank,
  cover_image, cover_theme, delivered_content
) VALUES
(
  'turnitin-plagiarism-ai-checker',
  'Turnit for Pagarism na Ai cheaker',
  'Other', 'service', NULL, true, false, 'active', 'Request Service',
  'Big Dream Writer Consult offers fast, affordable and confidential Turnitin plagiarism checks, AI detection reports, and academic review within 5–15 minutes.',
  E'Big Dream Writer Consult offers fast, affordable and confidential Turnitin plagiarism checks and AI detection reports.\n\n• Official Similarity & AI Writing Report PDF\n• Non-repository check (your paper is never stored)\n• Fast turnaround in 5–15 minutes\n• Affordable student-friendly rates',
  'Service delivery: PDF Report within 15 mins',
  'bigdreamwriter', 15, NULL,
  '/src/assets/images/prod_turnitin_check_1795944504312.jpg',
  '{"bgFrom":"#EFF6FF","bgTo":"#DBEAFE","accent":"#7A1424","label":"Verification Service","motif":"package"}'::jsonb,
  '{"headline":"Service Request & Upload Instructions","summary":"Submit your manuscript or proposal document directly via the Ibnstore delivery portal to receive your Turnitin Similarity + AI Report within 15 minutes.","files":[{"name":"Turnitin-Submission-Guide.pdf","size":"1.2 MB","format":"PDF"},{"name":"Sample-AI-Similarity-Report.pdf","size":"2.8 MB","format":"PDF"}]}'::jsonb
),
(
  'sirr-al-asrar-wa-mafatih-al-anwar',
  'SIRR AL-ASRAR WA MAFATIH AL-ANWAR',
  'E-books & PDFs', 'product', 3000, false, false, 'active', 'Buy Now',
  'SIRR AL-ASRAR WA MAFATIH AL-ANWAR (Siri ya Siri Zote na Funguo za Nuru) — Kitabu cha 2: Mafunzo ya Juu ya Rahmani, Tiba za Kina, Asrar za Kiroho na Miujiza 50 ya Kiwango cha Juu.',
  E'SIRR AL-ASRAR WA MAFATIH AL-ANWAR (Siri ya Siri Zote na Funguo za Nuru) ni muqaddima na kitabu cha pili chenye mafunzo ya juu ya Rahmani, tiba za kina, na maelezo yaliyoandikwa kwa ufasaha wa Kiswahili.\n\nMuundo wa Faili: High-Resolution PDF\nKurasa: 142\nInafunguka kwenye simu na kompyuta zote.',
  'PDF E-book · 142 pages · 14.5 MB',
  'ustadhimaalim', 29, NULL,
  '/src/assets/images/prod_sirr_asrar_1795944504571.jpg',
  '{"bgFrom":"#064E3B","bgTo":"#022C22","accent":"#D97706","label":"E-book PDF","motif":"book"}'::jsonb,
  '{"headline":"Your Digital E-book is Ready","summary":"Instant download unlocked for SIRR AL-ASRAR WA MAFATIH AL-ANWAR (Kiswahili Edition).","files":[{"name":"Sirr-Al-Asrar-Kitabu-cha-2.pdf","size":"14.5 MB","format":"PDF"}]}'::jsonb
),
(
  'sirr-al-barhatiyyah',
  'SIRR AL-BARHATIYYAH Kitabu cha Dua za Mteule, Tiba na Miujiza 50 ya Kiroho',
  'E-books & PDFs', 'product', 6000, false, false, 'active', 'Buy Now',
  'Kitabu cha "Sirr al-Barhatiyyah" kinahusiana moja kwa moja na utamaduni mkongwe wa elimu ya hekima za kiroho, dua na tafsiri za kina kwa Kiswahili.',
  E'Kitabu cha "Sirr al-Barhatiyyah" kimeandaliwa kwa tafsiri sahihi ya Kiswahili na mpangilio rahisi kusomeka.\n\n• Dua 50 zilizokusanywa kwa mpangilio\n• Maelezo ya historia na maana za maneno\n• Nakala ya PDF yenye ubora wa juu',
  'PDF E-book · 198 pages · 18.2 MB',
  'ustadhimaalim', 27, NULL,
  NULL,
  '{"bgFrom":"#0F2922","bgTo":"#071713","accent":"#EAB308","label":"E-book PDF","motif":"book"}'::jsonb,
  '{"headline":"Your Digital E-book is Ready","summary":"Download the complete PDF edition of Sirr al-Barhatiyyah.","files":[{"name":"Sirr-Al-Barhatiyyah-Complete.pdf","size":"18.2 MB","format":"PDF"}]}'::jsonb
),
(
  'smartphone-graphics-design-course',
  'Smartphone Graphics Design Course',
  'Course', 'product', 15000, false, false, 'active', 'Jiunge Sasa',
  'Hii ni course ya Graphics Design kwa kutumia simu ambapo utajifunza kutengeneza poster, flyer, logo, cv, business card, event banner, sticker na cover za vitabu.',
  E'Hii ni course ya Graphics Design kwa kutumia simu ambapo utajifunza kutengeneza poster, flyer, logo, cv, business card, event banner, sticker na cover za vitabu.\n\nCourse Outline:\n• Introduction & Design Principles\n• Poster & Social Media Flyer Design\n• Logo & Brand Identity on Mobile\n• CV, Business Cards & Book Covers\n• Exporting Print-Ready & HD Files',
  'Video Course · 12 HD Lessons + Practice Assets',
  'ubunifupocket', 29, NULL,
  '/src/assets/images/prod_graphics_course_1795944505240.jpg',
  '{"bgFrom":"#1E3A8A","bgTo":"#172554","accent":"#F8951E","label":"Video Course","motif":"video"}'::jsonb,
  '{"headline":"Smartphone Graphics Design Course Access","summary":"All 12 video lessons, font packs, and PixelLab/Canva mobile templates are unlocked below.","files":[{"name":"Module-01-to-06-Video-Lessons.zip","size":"420 MB","format":"MP4 Bundle"},{"name":"Module-07-to-12-Video-Lessons.zip","size":"485 MB","format":"MP4 Bundle"},{"name":"Ubunifu-Fonts-And-Templates.zip","size":"64 MB","format":"ZIP"}]}'::jsonb
),
(
  'telegram-bot-python-level-2',
  'Kozi ya Telegram Bot kwa Python: Level 2 (Kiswahili)',
  'Courses', 'product', 9000, false, false, 'active', 'Buy Now',
  'Endelea na Level 2: Jifunze kutengeneza inline buttons, kutuma faili, kuhifadhi data za watumiaji, na kuunganisha API kwenye Telegram Bot yako.',
  E'Level 2 inakupeleka hatua ya juu katika utengenezaji wa Telegram Bots kwa Python:\n\n• Inline Keyboards & Callback Queries\n• Kutuma PDF, Picha na Video kiotomatiki\n• Kuhifadhi data za watumiaji (JSON / SQLite)\n• Kuunganisha external APIs na webhooks',
  'PDF Guide + Python Source Code',
  'cybernest', 19, NULL,
  '/src/assets/images/prod_telegram_bot_1795944505901.jpg',
  '{"bgFrom":"#0F172A","bgTo":"#020617","accent":"#22D3EE","label":"Python Course","motif":"code"}'::jsonb,
  '{"headline":"Level 2 Python Bot Curriculum & Code","summary":"Download the Level 2 Kiswahili workbook and ready-to-run Colab/Python scripts.","files":[{"name":"Telegram-Bot-Level-2-Kiswahili.pdf","size":"8.4 MB","format":"PDF"},{"name":"level2-bot-source-code.zip","size":"1.8 MB","format":"ZIP"}]}'::jsonb
),
(
  'telegram-bot-python-level-1',
  'Kozi ya Telegram Bot kwa Python: Level 1 (Kiswahili)',
  'Courses', 'product', 5000, false, false, 'active', 'Buy Now',
  'Anza kutengeneza Telegram Bot kuanzia sifuri, kwa Kiswahili! Level 1 inakufundisha msingi wote kwa Python na Google Colab, bila gharama.',
  E'Anza kutengeneza Telegram Bot kuanzia sifuri, kwa Kiswahili! Level 1 inakufundisha msingi wote kwa Python na Google Colab, bila gharama.',
  'PDF + Colab Notebook · Kiswahili',
  'cybernest', 13, NULL,
  NULL,
  '{"bgFrom":"#0C192C","bgTo":"#060D18","accent":"#38BDF8","label":"Level 1 · Python","motif":"code"}'::jsonb,
  '{"headline":"Level 1 Python Bot Starter Pack","summary":"Your Kiswahili PDF guide and Google Colab starter notebook are ready.","files":[{"name":"Telegram-Bot-Level-1-Kiswahili.pdf","size":"6.1 MB","format":"PDF"},{"name":"starter-bot-colab.ipynb","size":"45 KB","format":"IPYNB"}]}'::jsonb
),
(
  'mbinu-za-kuuza-zaidi',
  'Mbinu za kuuza zaidi',
  'E-books & PDFs', 'product', 2000, false, false, 'active', 'Buy Now',
  'Siri za kuongeza mauzo yako kwa kutumia gharama ndogo na muda mfupi. Kitabu cha vitendo kwa wafanyabiashara wa kisasa.',
  'Kitabu cha "Mbinu za kuuza zaidi" kilichoandikwa na Joel Arthur Nanauka kinatoa mbinu za vitendo za kuvutia wateja, kujenga uaminifu, kufunga mauzo haraka, na kuongeza faida kwa kutumia gharama ndogo.',
  'E-book PDF · 96 pages · 5.4 MB',
  'joelnanauka', 42, NULL,
  '/src/assets/images/prod_mbina_kuuza_1795944506442.jpg',
  '{"bgFrom":"#D97706","bgTo":"#92400E","accent":"#FEF3C7","label":"Business E-book","motif":"book"}'::jsonb,
  '{"headline":"Mbinu za Kuuza Zaidi — Digital Edition","summary":"Download your personal copy of Mbinu za kuuza zaidi.","files":[{"name":"Mbinu-za-Kuuza-Zaidi-Joel-Nanauka.pdf","size":"5.4 MB","format":"PDF"}]}'::jsonb
),
(
  'capcut-pro-unlocked-new',
  'CapCut Pro Unlocked (new)',
  'Program', 'product', 0, false, true, 'active', 'Access Content',
  'CapCut pro mod lifetime unlocked. file type: APK file size: MB 310',
  E'CapCut pro mod lifetime unlocked.\nfile type: APK\nfile size: MB 310\n\nIncludes pro transitions, auto-captions export, 4K 60fps rendering, and chroma key tools ready for mobile video editors.',
  'APK Installer · 310 MB',
  'ibnrashidy', 1339, 1,
  NULL,
  '{"bgFrom":"#111827","bgTo":"#030712","accent":"#F59E0B","label":"Program · APK","motif":"app"}'::jsonb,
  '{"headline":"CapCut Pro Unlocked Package","summary":"Your APK download link and quick installation checklist are unlocked.","files":[{"name":"CapCut-Pro-v12.8-Unlocked.apk","size":"310 MB","format":"APK"},{"name":"Install-Instructions.txt","size":"4 KB","format":"TXT"}]}'::jsonb
),
(
  'kutengeneza-animation-kwa-ai',
  'Kutengeneza Animation kwa AI',
  'Videos', 'product', 0, false, true, 'active', 'Access Content',
  'Vitu na Maelekezo muhimu kuhusu jinsi ya Kutengeneza Animation videos kwakutumia AI.',
  E'Vitu na Maelekezo muhimu kuhusu jinsi ya Kutengeneza Animation videos kwakutumia AI.\n\nUtajifunza script, storyboarding, consistent 3D characters, AI voiceover na editing.',
  'Tutorial Pack · Video + Prompt Sheet',
  'ibnrashidy', 432, 2,
  '/src/assets/images/prod_ai_animation_1795944506911.jpg',
  '{"bgFrom":"#1E1B4B","bgTo":"#312E81","accent":"#818CF8","label":"AI Video Guide","motif":"video"}'::jsonb,
  '{"headline":"AI Animation Workflow Unlocked","summary":"Watch the step-by-step guide and copy the character consistency prompts.","files":[{"name":"AI-Animation-Master-Guide.mp4","size":"185 MB","format":"MP4"},{"name":"Character-Prompts-Sheet.pdf","size":"2.1 MB","format":"PDF"}]}'::jsonb
),
(
  'startimes-vip-unlocked',
  'Startimes VIP Unlocked',
  'Program', 'product', 0, false, true, 'active', 'Access Content',
  'Mwongozo na app package ya burudani ya simu yenye vituo na vipindi mbalimbali vya michezo na sinema.',
  'Pakua na fuata maelekezo rahisi ya kutumia kwenye Android smart device yako.',
  'Mobile Package · 42 MB',
  'ibnrashidy', 318, 3,
  NULL,
  '{"bgFrom":"#F97316","bgTo":"#C2410C","accent":"#FFFFFF","label":"Media App","motif":"app"}'::jsonb,
  '{"headline":"Package Ready to Access","summary":"Setup guide and verified package files are included below.","files":[{"name":"Media-App-Setup-Guide.pdf","size":"3.4 MB","format":"PDF"}]}'::jsonb
),
(
  'rise-of-the-tomb-raider',
  'Rise of the Tomb raider',
  'Games', 'product', 5000, false, false, 'active', 'Buy Now',
  'Cheza Rise of the tomb raider, adventure game kali kwenye simu yako au PC. Size: 24 GB Requirements: GameHub emulator app + Simu yenye RAM kuanzia 12 GB',
  'Cheza Rise of the Tomb Raider, adventure game kali kwenye simu yako au PC. Size: 24 GB. Inakuja na maelekezo kamili ya setup na settings bora kwa FPS nzuri.',
  'Game Files + Setup Guide · 24 GB',
  'ibnrashidy', 45, NULL,
  NULL,
  '{"bgFrom":"#1C1917","bgTo":"#44403C","accent":"#F97316","label":"Action Adventure","motif":"game"}'::jsonb,
  '{"headline":"Game Download & Emulator Configuration","summary":"Access the high-speed download parts and GameHub settings profile.","files":[{"name":"GameHub-Optimal-Settings.pdf","size":"4.2 MB","format":"PDF"},{"name":"ROTTR-Mirror-Download-Links.txt","size":"12 KB","format":"TXT"}]}'::jsonb
),
(
  'mafunzo-ya-kulipwa-youtube',
  'Mafunzo ya Kulipwa YouTube',
  'Courses', 'product', 60000, false, false, 'active', 'Buy Now',
  'Mafunzo kamili ya kuanza YouTube mpaka kulipwa. Haya ni mafunzo pekee ya kiswahili yanayo elezea kiundani kama unahitaji kuanza kulipwa kupitia YouTube.',
  'Mafunzo kamili ya kuanza YouTube mpaka kulipwa: niche, thumbnails, SEO ya YouTube na kuunganisha Google AdSense Tanzania.',
  'Full Video Course · 18 Modules',
  'ibnrashidy', 90, NULL,
  NULL,
  '{"bgFrom":"#991B1B","bgTo":"#450A0A","accent":"#FCA5A5","label":"YouTube Monetization","motif":"video"}'::jsonb,
  '{"headline":"YouTube Monetization Blueprint","summary":"Full 18-module Kiswahili YouTube course and AdSense setup checklist unlocked.","files":[{"name":"YouTube-Monetization-Modules.zip","size":"1.1 GB","format":"MP4 Bundle"},{"name":"AdSense-Tanzania-Checklist.pdf","size":"3.5 MB","format":"PDF"}]}'::jsonb
),
(
  'kutengeneza-app-za-simu',
  'Kutengeneza App za Simu',
  'Courses', 'product', 70000, false, false, 'active', 'Buy Now',
  'Jifunze Jinsi ya Kutengeneza Applications za Simu (Android)',
  'Jifunze hatua kwa hatua jinsi ya kubuni, kuunda, na kupakia Android applications kwenye Google Play Store.',
  'Course Bundle · Videos + Source Projects',
  'ibnrashidy', 91, NULL,
  NULL,
  '{"bgFrom":"#065F46","bgTo":"#064E3B","accent":"#34D399","label":"Android Development","motif":"code"}'::jsonb,
  '{"headline":"Android App Development Course","summary":"Course videos and starter Android studio templates are unlocked.","files":[{"name":"Android-Dev-Kiswahili-Course.zip","size":"890 MB","format":"ZIP"},{"name":"Starter-App-Templates.zip","size":"48 MB","format":"ZIP"}]}'::jsonb
),
(
  'matangazo-ya-ai-masterclass-2026',
  'Jifunze Kutengeneza Matangazo ya AI Masterclass 2026',
  'Course', 'product', 19999, false, false, 'active', 'Jiunge Sasa',
  'Jifunze jinsi ya kutengeneza matangazo ya kisasa kwa kutumia AI na kuanza kupata wateja pamoja na kipato kupitia skills za digital marketing na content creation.',
  'Ndani ya siku 2 tu utajifunza kutengeneza AI Ads zenye kuvutia, prompts & scripts, video editing + voice over, na mbinu za kupata wateja online.',
  'Masterclass · Video + Prompt Library',
  'robymedia', 80, NULL,
  NULL,
  '{"bgFrom":"#4C1D95","bgTo":"#1E1B4B","accent":"#C4B5FD","label":"AI Marketing 2026","motif":"prompt"}'::jsonb,
  '{"headline":"AI Ads Masterclass 2026 Unlocked","summary":"Access the masterclass recordings and conversion ad prompt pack.","files":[{"name":"AI-Ads-Masterclass-Recordings.zip","size":"640 MB","format":"MP4 Bundle"},{"name":"High-Converting-Ad-Prompts.pdf","size":"4.1 MB","format":"PDF"}]}'::jsonb
),
(
  'blur-pc-game-kwenye-simu',
  'Blur PC game kwenye Simu',
  'Games', 'product', 3000, false, false, 'active', 'Buy Now',
  'Cheza Blur racing game kali kwenye simu yako au PC. Size: 4 GB Requirements: GameHub emulator app + Simu yenye RAM kuanzia 8',
  'Cheza Blur racing game kali kwenye simu yako au PC. Size: 4 GB. Requirements: GameHub emulator app + Simu yenye RAM kuanzia 8 GB.',
  'Game Pack · 4 GB',
  'ibnrashidy', 54, NULL,
  NULL,
  '{"bgFrom":"#1E293B","bgTo":"#0F172A","accent":"#EC4899","label":"Racing Game","motif":"game"}'::jsonb,
  '{"headline":"Blur Mobile/PC Pack","summary":"Download link and controller mapping guide ready.","files":[{"name":"Blur-Setup-And-Mapping.pdf","size":"2.9 MB","format":"PDF"}]}'::jsonb
),
(
  'prompts-za-picha-kali',
  'Prompts za Picha kali',
  'Prompt', 'product', 0, false, true, 'active', 'Access Content',
  'Mkusanyiko wa AI image prompts 100+ za kutengeneza picha za studio, portraits, na product photography kwa ubora wa hali ya juu.',
  'Prompts 100+ zilizochujwa kwa umakini kwa ajili ya picha za kibiashara, editorial portraits, na matangazo ya bidhaa.',
  'PDF Prompt Pack · 100+ Prompts',
  'ibnrashidy', 215, NULL,
  NULL,
  '{"bgFrom":"#312E81","bgTo":"#1E1B4B","accent":"#A5B4FC","label":"Prompt Library","motif":"prompt"}'::jsonb,
  '{"headline":"100+ Studio Image Prompts","summary":"Copy-ready prompt library unlocked for your projects.","files":[{"name":"Studio-Image-Prompts-2026.pdf","size":"3.2 MB","format":"PDF"}]}'::jsonb
),
(
  'canva-business-flyer-templates',
  'East Africa Business Flyer & Social Templates Pack',
  'Templates', 'product', 8000, false, false, 'active', 'Buy Now',
  '45+ editable social media flyers, price lists, and WhatsApp status promo templates tailored for salons, boutiques, and electronics shops.',
  'Save hours designing daily promos. Includes 45+ fully editable Canva and PixelLab templates with Swahili and English layouts.',
  '45+ Editable Templates',
  'ubunifupocket', 64, NULL,
  NULL,
  '{"bgFrom":"#0F766E","bgTo":"#134E4A","accent":"#5EEAD4","label":"Design Templates","motif":"package"}'::jsonb,
  '{"headline":"45+ Flyer Templates Bundle","summary":"Open your Canva links and PixelLab PLP files immediately.","files":[{"name":"Business-Flyer-Pack-Links.pdf","size":"5.1 MB","format":"PDF"}]}'::jsonb
),
(
  'swahili-notion-finance-tracker',
  'Chama & SME Bookkeeping Tracker (Notion + Excel)',
  'Templates', 'product', 12000, false, false, 'pending', 'Buy Now',
  'Automated daily sales, M-Pesa reconciliation, and Chama contribution tracker built for Tanzanian small businesses.',
  'Includes Excel & Notion templates with automatic monthly profit summaries, stock alerts, and Chama group contribution tracking.',
  'Excel + Notion Template',
  'kiongozitech', 4, NULL,
  NULL,
  '{"bgFrom":"#0F766E","bgTo":"#064E3B","accent":"#99F6E4","label":"Bookkeeping Template","motif":"package"}'::jsonb,
  '{"headline":"Chama & SME Bookkeeping Pack","summary":"Excel workbook and Notion workspace link ready.","files":[{"name":"Chama-SME-Tracker-2026.xlsx","size":"2.4 MB","format":"XLSX"}]}'::jsonb
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.product_comments (id, product_id, parent_comment_id, author, date_label, body, likes) VALUES
  ('c-t1', 'turnitin-plagiarism-ai-checker', NULL, 'Amina Hassan', '11/12/2026', 'Huduma ya haraka sana, nimepata ripoti yangu ndani ya dakika 8.', 3),
  ('c-sg1', 'smartphone-graphics-design-course', NULL, 'Baraka Emmanuel', '10/18/2026', 'Somo la logo na flyer limenisaidia sana kupata wateja wa kwanza.', 4),
  ('r-sg1', 'smartphone-graphics-design-course', 'c-sg1', 'Ubunifupocket', '10/19/2026', 'Hongera sana Baraka! Endelea kufanya mazoezi kila siku.', 2),
  ('c-cc1', 'capcut-pro-unlocked-new', NULL, 'Malume', '6/24/2026', 'Kaka mbona ukitumia inasema no internet connect', 1),
  ('r-cc1', 'capcut-pro-unlocked-new', 'c-cc1', 'Ibn rashidy', '6/27/2026', 'new update soon', 2),
  ('r-cc2', 'capcut-pro-unlocked-new', 'c-cc1', 'Josepher Lihame', '8/28/2026', 'Ndio', 0),
  ('c-cc2', 'capcut-pro-unlocked-new', NULL, 'ISSA MOHAMMED ISSA', '6/15/2026', 'Good', 1)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.posts (id, title, category, author_handle, author_name, excerpt, body, status, pinned, published_at) VALUES
  (
    'post-mpesa-instant-payouts',
    'Instant Mobile Money Settlements Now Active for Verified Sellers',
    'Announcement',
    'admin',
    'Ibn rashidy',
    'Verified East African creators can now settle M-Pesa, Airtel Money, Mixx by Yas, and Halotel earnings on a faster daily cycle with transparent TZS receipts.',
    E'Ibnstore now settles verified creator balances directly to M-Pesa, Airtel Money, Mixx by Yas, and Halotel wallets in Tanzanian Shillings (TZS).\n\nPlatform fees remain fixed at 10% across all paid digital downloads and services, with full order receipts visible to administrators and instant access for buyers immediately after USSD confirmation.',
    'published',
    true,
    '2026-11-28'
  ),
  (
    'post-turnitin-academic-guidelines',
    'Quality Standards for Academic & AI Verification Services',
    'Creator Guide',
    'bigdreamwriter',
    'Big Dream Writer Consult',
    'How to offer confidential Turnitin similarity and AI writing checks without storing student manuscripts in public repositories.',
    E'Every academic verification service listed on Ibnstore must confirm non-repository submission so university theses and proposals are never indexed.\n\nDelivery turnarounds under 15 minutes receive higher buyer ratings and priority visibility across Browse.',
    'published',
    false,
    '2026-11-26'
  ),
  (
    'post-ai-video-ads-2026',
    'Creating High-Converting Swahili AI Video Ads in 2026',
    'Community',
    'robymedia',
    'ROBY MEDIA',
    'Practical tips on voiceover pacing, captions, and visual hooks for Tanzanian SMEs promoting digital courses and e-books.',
    E'Short-form mobile video remains the highest-converting traffic channel for East African creators.\n\nPair a clear Swahili problem statement in the first three seconds with a direct link to your Ibnstore listing and accept M-Pesa in one tap.',
    'published',
    false,
    '2026-11-24'
  ),
  (
    'post-holiday-creator-promo',
    'End-of-Year Digital Bundle Promotion Draft',
    'Promotion',
    'admin',
    'Ibn rashidy',
    'Upcoming December creator feature campaign for E-books, Notion templates, and Python coding workshops.',
    'Draft campaign schedule for featured trending slots in December 2026. Administrators can update pricing tiers, featured creators, and publish when live.',
    'draft',
    false,
    '2026-11-29'
  )
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.creator_requests (id, user_email, user_name, handle, tagline, reason, status, created_at) VALUES
  (
    'creq-seed-kiongozi',
    'hello@kiongozitech.tz',
    'Kiongozi Tech Labs',
    'kiongozitech',
    'Notion Templates & Small Business Bookkeeping Systems',
    'Applying to sell Swahili & English bookkeeping spreadsheets and Chama management templates for East African founders.',
    'pending',
    '2026-11-29T09:15:00.000Z'
  ),
  (
    'creq-seed-zara',
    'zara@zarastudio.co.tz',
    'Zara Creative Studio',
    'zaradesigns',
    'Wedding Invitation & Event Poster Templates',
    'Dar es Salaam designer creating editable Canva & CorelDraw event templates and digital print packages.',
    'pending',
    '2026-11-28T16:40:00.000Z'
  )
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.carousel_slides (id, title, subtitle, category, price_label, cta_label, image_url, product_id, author_name, active, sort_order) VALUES
  (
    'slide-turnitin-plagiarism-ai-checker',
    'Turnit for Pagarism na Ai cheaker',
    'Big Dream Writer Consult offers fast, affordable and confidential Turnitin plagiarism checks, AI detection reports, and academic review within 5–15 minutes.',
    'Other',
    'Negotiable',
    'Request Service',
    '/src/assets/images/prod_turnitin_check_1795944504312.jpg',
    'turnitin-plagiarism-ai-checker',
    'Big Dream Writer Consult',
    true,
    1
  ),
  (
    'slide-sirr-al-asrar-wa-mafatih-al-anwar',
    'SIRR AL-ASRAR WA MAFATIH AL-ANWAR',
    'SIRR AL-ASRAR WA MAFATIH AL-ANWAR (Siri ya Siri Zote na Funguo za Nuru) — Kitabu cha 2.',
    'E-books & PDFs',
    'TZS 3,000',
    'Buy Now',
    '/src/assets/images/prod_sirr_asrar_1795944504571.jpg',
    'sirr-al-asrar-wa-mafatih-al-anwar',
    'Ustadhi Maalim',
    true,
    2
  ),
  (
    'slide-smartphone-graphics-design-course',
    'Smartphone Graphics Design Course',
    'Hii ni course ya Graphics Design kwa kutumia simu: poster, flyer, logo, cv, business card na cover za vitabu.',
    'Course',
    'TZS 15,000',
    'Jiunge Sasa',
    '/src/assets/images/prod_graphics_course_1795944505240.jpg',
    'smartphone-graphics-design-course',
    'Ubunifupocket',
    true,
    3
  ),
  (
    'slide-telegram-bot-python-level-2',
    'Kozi ya Telegram Bot kwa Python: Level 2 (Kiswahili)',
    'Jifunze kutengeneza inline buttons, kutuma faili, kuhifadhi data za watumiaji, na kuunganisha API.',
    'Courses',
    'TZS 9,000',
    'Buy Now',
    '/src/assets/images/prod_telegram_bot_1795944505901.jpg',
    'telegram-bot-python-level-2',
    'Cyber Nest',
    true,
    4
  ),
  (
    'slide-mbinu-za-kuuza-zaidi',
    'Mbinu za kuuza zaidi',
    'Siri za kuongeza mauzo yako kwa kutumia gharama ndogo na muda mfupi.',
    'E-books & PDFs',
    'TZS 2,000',
    'Buy Now',
    '/src/assets/images/prod_mbina_kuuza_1795944506442.jpg',
    'mbinu-za-kuuza-zaidi',
    'Joel Arthur Nanauka',
    true,
    5
  ),
  (
    'slide-kutengeneza-animation-kwa-ai',
    'Kutengeneza Animation kwa AI',
    'Vitu na Maelekezo muhimu kuhusu jinsi ya Kutengeneza Animation videos kwakutumia AI.',
    'Videos',
    'FREE',
    'Access Content',
    '/src/assets/images/prod_ai_animation_1795944506911.jpg',
    'kutengeneza-animation-kwa-ai',
    'Ibn rashidy',
    true,
    6
  )
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.site_settings (id, site_content, admin_config)
VALUES (
  'default',
  '{
    "footerLinks": [
      {"id":"updates","label":"Creator Updates","path":"/updates","section":"marketplace","visible":true,"builtIn":true},
      {"id":"about","label":"About Us","path":"/about","section":"support","visible":true,"builtIn":true},
      {"id":"contact","label":"Contact","path":"/contact","section":"support","visible":true,"builtIn":true},
      {"id":"faq","label":"FAQ","path":"/faq","section":"support","visible":true,"builtIn":true},
      {"id":"terms","label":"Terms of Service","path":"/terms","section":"legal","visible":true,"builtIn":true},
      {"id":"privacy","label":"Privacy Policy","path":"/privacy","section":"legal","visible":true,"builtIn":true}
    ],
    "moreTitle": "More, Help Desk & Marketplace Directory",
    "moreSubtitle": "The premium marketplace for digital products in East Africa. Buy & sell with mobile money, reach Admin support directly, or explore guides and policies below.",
    "updatesTitle": "Creator Updates & Guides",
    "updatesSubtitle": "Announcements, guides, and stories from Ibnstore creators across East Africa.",
    "aboutTitle": "About Ibnstore",
    "aboutBody": "Ibnstore is a marketplace for digital products and services in East Africa. Sellers list e-books, courses, templates, software and services; buyers pay from their phone and get the files immediately.\n\nPayment goes through M-Pesa, Airtel Money, Mixx by Yas, and Halotel, so no card or bank account is needed on either side. Prices are in Tanzanian shillings.\n\nAnyone can browse and buy. Selling requires an account that we review first, so every listing on the site belongs to a seller we have checked.",
    "contactTitle": "Contact Support",
    "contactSubtitle": "Need help with a mobile money purchase or seller verification? Send us a note below.",
    "contactEmail": "support@ibnstore.store",
    "supportPhone": "+255 712 345 678",
    "whatsappNumber": "+255 712 345 678",
    "supportHours": "Mon – Sat · 08:00 – 20:00 EAT",
    "supportLocation": "Dar es Salaam, Tanzania",
    "socialLinks": [
      {"id":"social-instagram","platform":"instagram","label":"Instagram","url":"https://instagram.com/ibnstore.ea","visible":true},
      {"id":"social-youtube","platform":"youtube","label":"YouTube","url":"https://youtube.com/@ibnstore","visible":true},
      {"id":"social-tiktok","platform":"tiktok","label":"TikTok","url":"https://tiktok.com/@ibnstore","visible":true},
      {"id":"social-telegram","platform":"telegram","label":"Telegram","url":"https://t.me/ibnstore","visible":true}
    ],
    "faqTitle": "Frequently Asked Questions",
    "faqs": [
      {"id":"faq-buy","question":"How do I buy a product?","answer":"Select any product or service, click Buy Now (or Jiunge Sasa), pick M-Pesa, Airtel Money, Mixx by Yas, or Halotel, and confirm the USSD prompt on your phone. Your digital files unlock immediately in your Library."},
      {"id":"faq-sell","question":"How do I become a seller?","answer":"Create a free Ibnstore account via Get Started and submit a creator request from your Profile. All new creator profiles are reviewed by Ibn rashidy to keep the marketplace trustworthy."},
      {"id":"faq-payments","question":"What payment methods are supported?","answer":"Ibnstore supports Tanzanian mobile money wallets including M-Pesa (Vodacom), Airtel Money, Mixx by Yas (Tigo Pesa), and Halotel (HaloPesa) in TZS."},
      {"id":"faq-access","question":"How do I access my purchased content?","answer":"After payment confirmation, download buttons unlock immediately on the product page and stay available anytime inside your Library."},
      {"id":"faq-refund","question":"Can I get a refund?","answer":"Because digital files are delivered instantaneously, refunds are reviewed case-by-case if a file is corrupted, incomplete, or materially different from its description."},
      {"id":"faq-payouts","question":"How do sellers get paid?","answer":"Payouts settle directly to the creator’s registered mobile money number on a scheduled settlement cycle with transparent transaction records."}
    ],
    "termsTitle": "Terms of Service",
    "termsBody": "By accessing Ibnstore, you agree to use the marketplace lawfully and respect creators'' intellectual property rights. Digital downloads are licensed for personal or single-business use unless stated otherwise on the product page.\n\nSellers are responsible for ensuring they hold distribution rights to every e-book, course, template, or software package they list. Ibnstore reviews creator accounts prior to listing activation.\n\nAll prices are listed in Tanzanian Shillings (TZS) and settled via supported East African mobile money providers.",
    "privacyTitle": "Privacy Policy",
    "privacyBody": "Ibnstore collects only the account and transaction information needed to deliver your purchased digital products, notify you of creator updates, and process mobile money payouts.\n\nWe never sell personal contact information or mobile money phone numbers to third parties."
  }'::jsonb,
  '{
    "displayName": "Ibn rashidy",
    "email": "yuscoreaction4@gmail.com",
    "roleLabel": "Super Admin",
    "supportBio": "Super Admin · Direct Ibnstore Support",
    "platformFeePercent": 10,
    "requireListingApproval": false,
    "allowCreatorRequests": true,
    "allowProductComments": true,
    "requireSignInOnVisit": false,
    "defaultAdminTab": "overview"
  }'::jsonb
)
ON CONFLICT (id) DO NOTHING;

NOTIFY pgrst, 'reload schema';
