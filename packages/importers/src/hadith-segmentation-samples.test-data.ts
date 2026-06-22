// Snapshot generated from https://www.thaqalayn-api.net on 2026-06-21.
// Keep this fixture deterministic; tests must not call the network.

import type { HadithSegmentationStatus } from './hadith-segmentation'

export interface ThaqalaynHadithSegmentationSample {
  bookId: string
  id: number
  url: string
  category: string
  chapter: string
  englishText: string
  arabicText: string
  expectedEnglishStatus: HadithSegmentationStatus
  expectedEnglishBodyPrefix?: string
  expectedArabicStatus: HadithSegmentationStatus
  expectedArabicBodyPrefix?: string
}

export const thaqalaynHadithSegmentationSamples: readonly ThaqalaynHadithSegmentationSample[] =
  [
    {
      bookId: 'Al-Kafi-Volume-1-Kulayni',
      id: 2,
      url: 'https://www.thaqalayn-api.net/api/Al-Kafi-Volume-1-Kulayni/2',
      category: 'The Book of Intelligence and Ignorance',
      chapter: 'The Book of Intelligence and Ignorance',
      englishText:
        ' 1. Abu Ja’far Muhammad ibn Ya’qub has narrated from a number of our people of whom one is Muhammad ibn Yahya al-‘Attar who narrated from Ahmad ibn Muhammad from Hassan ibn Mahbub from ’Ala’ ibn Razin from Muhammad ibn Muslim from abu Ja’far (a.s) who has said the following. “ When Allah, God, created Intelligence He made it speak and then He said to it, ‘Come forward’. It came forward. He then said, “Go back.” It went back. Then Allah said, “I swear by My honor and glory that I have not created any creature more beloved to Me than you. I will not perfect you in anyone except those whom I love. I, however, will command only you to do things and prohibit only you from doing certain things. I will grand blessings (rewards) to you only and will subject only you to punishments.”',
      arabicText:
        ' 1ـ أَخْبَرَنَا أَبُو جَعْفَرٍ مُحَمَّدُ بْنُ يَعْقُوبَ قَالَ حَدَّثَنِي عِدَّةٌ مِنْ أَصْحَابِنَا مِنْهُمْ مُحَمَّدُ بْنُ يَحْيَى الْعَطَّارُ عَنْ أَحْمَدَ بْنِ مُحَمَّدٍ عَنِ الْحَسَنِ بْنِ مَحْبُوبٍ عَنِ الْعَلاءِ بْنِ رَزِينٍ عَنْ مُحَمَّدِ بْنِ مُسْلِمٍ عَنْ ابي جعفر (عَلَيْهِ السَّلام) قَالَ لَمَّا خَلَقَ الله الْعَقْلَ اسْتَنْطَقَهُ ثُمَّ قَالَ لَهُ أَقْبِلْ فَأَقْبَلَ ثُمَّ قَالَ لَهُ أَدْبِرْ فَأَدْبَرَ ثُمَّ قَالَ وَعِزَّتِي وَجَلالِي مَا خَلَقْتُ خَلْقاً هُوَ أَحَبُّ إِلَيَّ مِنْكَ وَلا أَكْمَلْتُكَ إِلا فِيمَنْ أُحِبُّ أَمَا إِنِّي إِيَّاكَ آمُرُ وَإِيَّاكَ أَنْهَى وَإِيَّاكَ أُعَاقِبُ وَإِيَّاكَ أُثِيبُ.',
      expectedEnglishStatus: 'segmented',
      expectedEnglishBodyPrefix: 'When Allah, God, created',
      expectedArabicStatus: 'segmented',
      expectedArabicBodyPrefix: 'لَمَّا خَلَقَ الله الْعَ',
    },
    {
      bookId: 'Al-Kafi-Volume-1-Kulayni',
      id: 38,
      url: 'https://www.thaqalayn-api.net/api/Al-Kafi-Volume-1-Kulayni/38',
      category: 'The Book on Virtue of Knowledge',
      chapter:
        '1. Chapter on the necessity to seek knowledge and the recommendations to learn',
      englishText:
        ' 1. Muhammad ibn Ya‘qub has narrated from Ali ibn Ibrahim ibn Hashim from his father from al-Hassan ibn abu al-Hassan al-Farisi from ‘Abd al-Rahman ibn Ziyad from his father from abu ‘Abdallah (a.s.) who has said the following. “The Messenger of Allah said, ‘Seeking knowledge is obligatory for every Muslim. Let it be known that Allah loves those who seek knowledge.”',
      arabicText:
        ' 1ـ أَخْبَرَنَا مُحَمَّدُ بْنُ يَعْقُوبَ عَنْ عَلِيِّ بْنِ إِبْرَاهِيمَ بْنِ هَاشِمٍ عَنْ أَبِيهِ عَنِ الْحَسَنِ بْنِ أَبِي الْحُسَيْنِ الْفَارِسِيِّ عَنْ عَبْدِ الرَّحْمَنِ بْنِ زَيْدٍ عَنْ أَبِيهِ عَنْ أَبِي عَبْدِ الله (عَلَيْهِ السَّلام) قَالَ قَالَ رَسُولُ الله (صَلَّى اللهُ عَلَيْهِ وَآلِه) طَلَبُ الْعِلْمِ فَرِيضَةٌ عَلَى كُلِّ مُسْلِمٍ أَلا إِنَّ الله يُحِبُّ بُغَاةَ الْعِلْمِ.',
      expectedEnglishStatus: 'segmented',
      expectedEnglishBodyPrefix: 'The Messenger of Allah s',
      expectedArabicStatus: 'segmented',
      expectedArabicBodyPrefix: 'قَالَ رَسُولُ الله (صَلّ',
    },
    {
      bookId: 'Al-Kafi-Volume-1-Kulayni',
      id: 46,
      url: 'https://www.thaqalayn-api.net/api/Al-Kafi-Volume-1-Kulayni/46',
      category: 'The Book on Virtue of Knowledge',
      chapter:
        '1. Chapter on the necessity to seek knowledge and the recommendations to learn',
      englishText:
        ' 9. Ali ibn Muhammad has narrated from Sahl ibn Ziyad from Muhammad ibn ‘Isa from one who narrated to him from abu ‘Abdallah (a.s.) the following. “A man said asked, ‘May Allah take my soul in your service, a man believes in this fact, (Leadership of Ahlul Bayt with Divine Authority) but keeps himself at home and does not acquaint himself with his brethren.” Abu ‘Abdallah (a.s.) said, “How he achieves good understanding of his religion?”',
      arabicText:
        ' 9ـ عَلِيُّ بْنُ مُحَمَّدٍ عَنْ سَهْلِ بْنِ زِيَادٍ عَنْ مُحَمَّدِ بْنِ عِيسَى عَمَّنْ رَوَاهُ عَنْ أَبِي عَبْدِ الله (عَلَيْهِ السَّلام) قَالَ قَالَ لَهُ رَجُلٌ جُعِلْتُ فِدَاكَ رَجُلٌ عَرَفَ هَذَا الامْرَ لَزِمَ بَيْتَهُ وَلَمْ يَتَعَرَّفْ إِلَى أَحَدٍ مِنْ إِخْوَانِهِ قَالَ فَقَالَ كَيْفَ يَتَفَقَّهُ هَذَا فِي دِينِهِ.',
      expectedEnglishStatus: 'segmented',
      expectedEnglishBodyPrefix: 'A man said asked, ‘May A',
      expectedArabicStatus: 'segmented',
      expectedArabicBodyPrefix: 'قَالَ لَهُ رَجُلٌ جُعِلْ',
    },
    {
      bookId: 'Al-Kafi-Volume-1-Kulayni',
      id: 100,
      url: 'https://www.thaqalayn-api.net/api/Al-Kafi-Volume-1-Kulayni/100',
      category: 'The Book on Virtue of Knowledge',
      chapter: '11. Prohibition on Speaking without Knowledge.',
      englishText:
        ' 3. Muhammad ibn Yahya has narrated from Ahmad ibn Muhammad ibn ‘Isa from al-Hassan ibn Mahbub from Ali ibn al-Ri’ab from abu ‘Ubayda al-Hadhdha’ from abu Ja’far (a.s.) who has said the following. “The angels of mercy and the angels of wickedness condemn those who give to people fatwas without knowledge and guidance. Such people will be held responsible for the sins of all those who have followed such fatwas.”',
      arabicText:
        ' 3ـ مُحَمَّدُ بْنُ يَحْيَى عَنْ أَحْمَدَ بْنِ مُحَمَّدِ بْنِ عِيسَى عَنِ الْحَسَنِ بْنِ مَحْبُوبٍ عَنْ عَلِيِّ بْنِ رِئَابٍ عَنْ أَبِي عُبَيْدَةَ الْحَذَّاءِ عَنْ ابي جعفر (عَلَيْهِ السَّلام) قَالَ مَنْ أَفْتَى النَّاسَ بِغَيْرِ عِلْمٍ وَلا هُدًى لَعَنَتْهُ مَلائِكَةُ الرَّحْمَةِ وَمَلائِكَةُ الْعَذَابِ وَلَحِقَهُ وِزْرُ مَنْ عَمِلَ بِفُتْيَاهُ.',
      expectedEnglishStatus: 'segmented',
      expectedEnglishBodyPrefix: 'The angels of mercy and ',
      expectedArabicStatus: 'segmented',
      expectedArabicBodyPrefix: 'مَنْ أَفْتَى النَّاسَ بِ',
    },
    {
      bookId: 'Al-Kafi-Volume-1-Kulayni',
      id: 200,
      url: 'https://www.thaqalayn-api.net/api/Al-Kafi-Volume-1-Kulayni/200',
      category: 'The Book on Virtue of Knowledge',
      chapter: '21. Chapter on the Differences in al-Hadith',
      englishText:
        ' 9. It is narrated from him from his father from Isma’il ibn Marrar from Yunus from Dawud ibn Farqad from Mu‘alla ibn Khunays who has said the following. “I asked Imam abu ‘Abdallah (a.s.), ‘If we receive a Hadith from first of you and from the members of your later generation which one should we follow?” The Imam replied, “Follow it until you receive it from the living Imam. When it comes from a living Imam follow his words.” The Imam than said, “We by Allah, like you to follow what is easy for you.” In another Hadith it is says, “Follow whichever the newest.”’',
      arabicText:
        ' 9ـ وَعَنْهُ عَنْ أَبِيهِ عَنْ إِسْمَاعِيلَ بْنِ مَرَّارٍ عَنْ يُونُسَ عَنْ دَاوُدَ بْنِ فَرْقَدٍ عَنِ الْمُعَلَّى بْنِ خُنَيْسٍ قَالَ قُلْتُ لابِي عَبْدِ الله (عَلَيْهِ السَّلام) إِذَا جَاءَ حَدِيثٌ عَنْ أَوَّلِكُمْ وَحَدِيثٌ عَنْ آخِرِكُمْ بِأَيِّهِمَا نَأْخُذُ فَقَالَ خُذُوا بِهِ حَتَّى يَبْلُغَكُمْ عَنِ الْحَيِّ فَإِنْ بَلَغَكُمْ عَنِ الْحَيِّ فَخُذُوا بِقَوْلِهِ قَالَ ثُمَّ قَالَ أَبُو عَبْدِ الله (عَلَيْهِ السَّلام) إِنَّا وَالله لا نُدْخِلُكُمْ إِلا فِيمَا يَسَعُكُمْ وَفِي حَدِيثٍ آخَرَ خُذُوا بِالاحْدَثِ.',
      expectedEnglishStatus: 'segmented',
      expectedEnglishBodyPrefix: 'I asked Imam abu ‘Abdall',
      expectedArabicStatus: 'segmented',
      expectedArabicBodyPrefix: 'قُلْتُ لابِي عَبْدِ الله',
    },
    {
      bookId: 'Al-Kafi-Volume-1-Kulayni',
      id: 500,
      url: 'https://www.thaqalayn-api.net/api/Al-Kafi-Volume-1-Kulayni/500',
      category: 'The Book about people with Divine Authority',
      chapter: '10. The Imams (a.s.) are the only true guides',
      englishText:
        ' 2. Ali ibn Ibrahim has narrated from his father from Muhammad ibn abu ‘Umayr from ibn ’Udhayna from Buray al-‘Ijli from Ima abu Ja’far (a.s.) who has said the following about the words of Allah. “(Muhammad), you are only a Warner. For every nation there is a guide. (13:7)” The Imam (a.s.) said that at all times there is a guide from us who guides people to the teachings of the Holy Prophet (s.a.) Of the guides who possess Divine authority after the holy Prophet (s.a.) is Amir al-Mu’minin (a.s.) and his successors one after the other.”',
      arabicText:
        ' 2ـ عَلِيُّ بْنُ إِبْرَاهِيمَ عَنْ أَبِيهِ عَنْ مُحَمَّدِ بْنِ أَبِي عُمَيْرٍ عَنِ ابْنِ أُذَيْنَةَ عَنْ بُرَيْدٍ الْعِجْلِيِّ عَنْ ابي جعفر (عَلَيْهِ السَّلام) فِي قَوْلِ الله عَزَّ وَجَلَّ إِنَّما أَنْتَ مُنْذِرٌ وَلِكُلِّ قَوْمٍ هادٍ فَقَالَ رَسُولُ الله (صَلَّى اللهُ عَلَيْهِ وَآلِه) الْمُنْذِرُ وَلِكُلِّ زَمَانٍ مِنَّا هَادٍ يَهْدِيهِمْ إِلَى مَا جَاءَ بِهِ نَبِيُّ الله (صَلَّى اللهُ عَلَيْهِ وَآلِه) ثُمَّ الْهُدَاةُ مِنْ بَعْدِهِ عَلِيٌّ ثُمَّ الاوْصِيَاءُ وَاحِدٌ بَعْدَ وَاحِدٍ.',
      expectedEnglishStatus: 'segmented',
      expectedEnglishBodyPrefix: '(Muhammad), you are only',
      expectedArabicStatus: 'unsegmented',
    },
    {
      bookId: 'Al-Kafi-Volume-1-Kulayni',
      id: 900,
      url: 'https://www.thaqalayn-api.net/api/Al-Kafi-Volume-1-Kulayni/900',
      category: 'The Book about people with Divine Authority',
      chapter:
        '80. The Issue of Disappearance (of the twelfth Imam (a.s.) from Public Sight',
      englishText:
        ' 16. A number of our people has narrated from Ahmad ibn Muhammad from al-Hassan ibn Ali al-Washsha’ from Ali ibn abu Hamza from abu Basir from abu ‘Abdallah (a.s.) who has said the following. “It is necessary for the person in charge of this task (Leadership with Divine Authority) to disappear from the public sight and in his disappearance form public sight he must remain away from public. How good is Tayba, the city of Madina, for dwelling and living with thirty people is not frightening isolation.”',
      arabicText:
        ' 16ـ عِدَّةٌ مِنْ أَصْحَابِنَا عَنْ أَحْمَدَ بْنِ مُحَمَّدٍ عَنِ الْحَسَنِ بْنِ عَلِيٍّ الْوَشَّاءِ عَنْ عَلِيِّ بْنِ أَبِي حَمْزَةَ عَنْ أَبِي بَصِيرٍ عَنْ أَبِي عَبْدِ الله (عَلَيْهِ السَّلام) قَالَ لا بُدَّ لِصَاحِبِ هَذَا الامْرِ مِنْ غَيْبَةٍ وَلا بُدَّ لَهُ فِي غَيْبَتِهِ مِنْ عُزْلَةٍ وَنِعْمَ الْمَنْزِلُ طَيْبَةُ وَمَا بِثَلاثِينَ مِنْ وَحْشَةٍ.',
      expectedEnglishStatus: 'segmented',
      expectedEnglishBodyPrefix: 'It is necessary for the ',
      expectedArabicStatus: 'segmented',
      expectedArabicBodyPrefix: 'لا بُدَّ لِصَاحِبِ هَذَا',
    },
    {
      bookId: 'Al-Kafi-Volume-1-Kulayni',
      id: 1046,
      url: 'https://www.thaqalayn-api.net/api/Al-Kafi-Volume-1-Kulayni/1046',
      category: 'The Book about people with Divine Authority',
      chapter:
        '102. The Hadith (statements) of Ahl al-Bayt (members of the family of Prophet Muhammad) is Difficult and becomes Difficult',
      englishText:
        ' 1. d ibn Sinan from ‘Ammar ibn Marwan from Jabir who has said the following. “Abu Ja‘far (a.s.) has said that the Messenger of Allah has said, ‘The Hadith (statements) of Ahl al-Bayt (members of the family of Prophet Muhammad) is difficult and it becomes difficult. No one believes in it except the angels that are close to Allah or the Prophets who are Messengers also, a servant of Allah whose He has tested for faith. Whatever would come to you of the Hadith (statements) of Ahl al-Bayt of Muhammad (members of the family of Prophet Muhammad), if your heart would feel relief and you recognized them accept them. Whatever that would cause antipathy in your hearts and you could not recognize leave them to Allah, to the Messenger of Allah and the scholar from Ahl al-Bayt of Muhammad. The ones to perish are those who do not accept Hadith of Ahl al-Bayt (members of the family of Prophet Muhammad).Whenever one is narrated to them they say, “By Allah, this was not and that was not.” Denial is disbelief.”',
      arabicText:
        ' 1ـ مُحَمَّدُ بْنُ يَحْيَى عَنْ مُحَمَّدِ بْنِ الْحُسَيْنِ عَنْ مُحَمَّدِ بْنِ سِنَانٍ عَنْ عَمَّارِ بْنِ مَرْوَانَ عَنْ جَابِرٍ قَالَ قَالَ أَبُو جَعْفَرٍ (عَلَيْهِ السَّلام) قَالَ رَسُولُ الله (صَلَّى اللهُ عَلَيْهِ وَآلِه) إِنَّ حَدِيثَ آلِ مُحَمَّدٍ صَعْبٌ مُسْتَصْعَبٌ لا يُؤْمِنُ بِهِ إِلا مَلَكٌ مُقَرَّبٌ أَوْ نَبِيٌّ مُرْسَلٌ أَوْ عَبْدٌ امْتَحَنَ الله قَلْبَهُ لِلايمَانِ فَمَا وَرَدَ عَلَيْكُمْ مِنْ حَدِيثِ آلِ مُحَمَّدٍ (صَلَّى اللهُ عَلَيْهِ وَآلِه) فَلانَتْ لَهُ قُلُوبُكُمْ وَعَرَفْتُمُوهُ فَاقْبَلُوهُ وَمَا اشْمَأَزَّتْ مِنْهُ قُلُوبُكُمْ وَأَنْكَرْتُمُوهُ فَرُدُّوهُ إِلَى الله وَإِلَى الرَّسُولِ وَإِلَى الْعَالِمِ مِنْ آلِ مُحَمَّدٍ وَإِنَّمَا الْهَالِكُ أَنْ يُحَدِّثَ أَحَدُكُمْ بِشَيْ‏ءٍ مِنْهُ لا يَحْتَمِلُهُ فَيَقُولَ وَالله مَا كَانَ هَذَا وَالله مَا كَانَ هَذَا وَالانْكَارُ هُوَ الْكُفْرُ.',
      expectedEnglishStatus: 'segmented',
      expectedEnglishBodyPrefix: 'Abu Ja‘far (a.s.) has sa',
      expectedArabicStatus: 'segmented',
      expectedArabicBodyPrefix: 'قَالَ أَبُو جَعْفَرٍ (عَ',
    },
    {
      bookId: 'Al-Kafi-Volume-2-Kulayni',
      id: 1,
      url: 'https://www.thaqalayn-api.net/api/Al-Kafi-Volume-2-Kulayni/1',
      category: 'The Book of Belief and Disbelief',
      chapter: '1. The Clay from Which the Believers and Unbelievers Are Made',
      englishText:
        '1. Ali ibn Ibrahim has narrated from his father from Hammad ibn ‘Isa from Rib’i ibn ‘Abd Allah from a man from Ali ibn al-Husayn (a.s.) who has said the following: “Allah, the Majestic, the Glorious, created the prophets from the clay of ‘Illiyiyyn (paradise), both their bodies and souls. He made the hearts of the believers from such clay and He made their bodies from a world lower than that world. He created the unbelievers, both their bodies and souls from the clay of Sijjin (fire). He thus mixed the two clays. For this reason children of unbelievers become believers and vice versa. For this reason the believers get afflicted with evil and unbelievers receive good things. Thus, the hearts of the believers incline to that from which they are created and the hearts of the unbelievers incline to that from which they are created.” ',
      arabicText:
        '1ـ عَلِيُّ بْنُ إِبْرَاهِيمَ عَنْ أَبِيهِ عَنْ حَمَّادِ بْنِ عِيسَى عَنْ رِبْعِيِّ بْنِ عَبْدِ الله عَنْ رَجُلٍ عَنْ عَلِيِّ بْنِ الْحُسَيْنِ (عَلَيهِما السَّلام) قَالَ إِنَّ الله عَزَّ وَجَلَّ خَلَقَ النَّبِيِّينَ مِنْ طِينَةِ عِلِّيِّينَ قُلُوبَهُمْ وَأَبْدَانَهُمْ وَخَلَقَ قُلُوبَ الْمُؤْمِنِينَ مِنْ تِلْكَ الطِّينَةِ وَجَعَلَ خَلْقَ أَبْدَانِ الْمُؤْمِنِينَ مِنْ دُونِ ذَلِكَ وَخَلَقَ الْكُفَّارَ مِنْ طِينَةِ سِجِّينٍ قُلُوبَهُمْ وَأَبْدَانَهُمْ فَخَلَطَ بَيْنَ الطِّينَتَيْنِ فَمِنْ هَذَا يَلِدُ الْمُؤْمِنُ الْكَافِرَ وَيَلِدُ الْكَافِرُ الْمُؤْمِنَ وَمِنْ هَاهُنَا يُصِيبُ الْمُؤْمِنُ السَّيِّئَةَ وَمِنْ هَاهُنَا يُصِيبُ الْكَافِرُ الْحَسَنَةَ فَقُلُوبُ الْمُؤْمِنِينَ تَحِنُّ إِلَى مَا خُلِقُوا مِنْهُ وَقُلُوبُ الْكَافِرِينَ تَحِنُّ إِلَى مَا خُلِقُوا مِنْهُ.',
      expectedEnglishStatus: 'segmented',
      expectedEnglishBodyPrefix: 'Allah, the Majestic, the',
      expectedArabicStatus: 'segmented',
      expectedArabicBodyPrefix: 'إِنَّ الله عَزَّ وَجَلَّ',
    },
    {
      bookId: 'Al-Kafi-Volume-2-Kulayni',
      id: 3,
      url: 'https://www.thaqalayn-api.net/api/Al-Kafi-Volume-2-Kulayni/3',
      category: 'The Book of Belief and Disbelief',
      chapter: '1. The Clay from Which the Believers and Unbelievers Are Made',
      englishText:
        '3. Ali ibn Ibrahim has narrated from his father from ibn Mahbub from Salih ibn Sahl who has said that I asked abu abu ‘Abd Allah (a.s.) the following: “May Allah keep my soul of service to you, from what kind of material has Allah, the Majestic, the Glorious, created the clay of the believers? He then replied, ‘He has created them with the clay from which the prophets were made. Thus, they never become unclean.’” ',
      arabicText:
        '3ـ عَلِيُّ بْنُ إِبْرَاهِيمَ عَنْ أَبِيهِ عَنِ ابْنِ مَحْبُوبٍ عَنْ صَالِحِ بْنِ سَهْلٍ قَالَ قُلْتُ لأبِي عَبْدِ الله (عَلَيهِ السَّلام) جُعِلْتُ فِدَاكَ مِنْ أَيِّ شَيْ‏ءٍ خَلَقَ الله عَزَّ وَجَلَّ طِينَةَ الْمُؤْمِنِ فَقَالَ مِنْ طِينَةِ الأنْبِيَاءِ فَلَمْ تَنْجَسْ أَبَداً.',
      expectedEnglishStatus: 'segmented',
      expectedEnglishBodyPrefix: 'May Allah keep my soul o',
      expectedArabicStatus: 'segmented',
      expectedArabicBodyPrefix: 'قُلْتُ لأبِي عَبْدِ الله',
    },
    {
      bookId: 'Al-Kafi-Volume-2-Kulayni',
      id: 5,
      url: 'https://www.thaqalayn-api.net/api/Al-Kafi-Volume-2-Kulayni/5',
      category: 'The Book of Belief and Disbelief',
      chapter: '1. The Clay from Which the Believers and Unbelievers Are Made',
      englishText:
        '5. A number of our people have narrated from Sahl ibn Ziyad, who has narrated from more than one person from al-Husayn ibn al-Hassan. All of the above have narrated from Muhammad ibn ‘Uwarma from Muhammad ibn Ali from ‘Isma’il ibn Yasar from ‘Uthman ibn Yusuf who has said that, reported to him ‘Abd Allah ibn Kaysan, from abu ‘Abd Allah (a.s.) who has said the following: “Once I said to the Imam, ‘May Allah keep my soul in service for your cause, I am your servant, abu ‘Abd Allah ibn Kaysan.’ The Imam said, ‘I know your genealogy. However, I do not know you (so well).’ I said, ‘I was born in the mountains and grew up in the land of Persia. I associate with people in business and other occasions. I, thus, associate with a man and find his appearance very good, to be of good manners and more trustworthy. When I investigate 1 find him to be one of your enemies. I also associate with another man who has bad manners, is less trustworthy and hot tempered. I then investigate and find him to be of your supporters and followers. Why is it so?’ “He (the Imam) said, ‘O ibn Kaysan, Allah, the Majestic, the Glorious, took a clay from paradise and also from fire and then mixed them together. Then He separated this from that and that from this. The good appearances, good manners and trustworthiness that you find in them (our enemies) is because of the touch of the clay from paradise but they will return to that from which they are made. The deceitfulness, bad manners and hot-temperament that you find in them (our supporters and followers) is because of the touch of the clay from fire, however, they will return to that from which they were made.’” ',
      arabicText:
        '5ـ عِدَّةٌ مِنْ أَصْحَابِنَا عَنْ سَهْلِ بْنِ زِيَادٍ وَغَيْرِ وَاحِدٍ عَنِ الْحُسَيْنِ بْنِ الْحَسَنِ جَمِيعاً عَنْ مُحَمَّدِ بْنِ أُورَمَةَ عَنْ مُحَمَّدِ بْنِ عَلِيٍّ عَنْ إِسْمَاعِيلَ بْنِ يَسَارٍ عَنْ عُثْمَانَ بْنِ يُوسُفَ قَالَ أَخْبَرَنِي عَبْدُ الله بْنُ كَيْسَانَ عَنْ أَبِي عَبْدِ الله (عَلَيهِ السَّلام) قَالَ قُلْتُ لَهُ جُعِلْتُ فِدَاكَ أَنَا مَوْلاكَ عَبْدُ الله بْنُ كَيْسَانَ قَالَ أَمَّا النَّسَبُ فَأَعْرِفُهُ وَأَمَّا أَنْتَ فَلَسْتُ أَعْرِفُكَ قَالَ قُلْتُ لَهُ إِنِّي وُلِدْتُ بِالْجَبَلِ وَنَشَأْتُ فِي أَرْضِ فَارِسَ وَإِنَّنِي أُخَالِطُ النَّاسَ فِي التِّجَارَاتِ وَغَيْرِ ذَلِكَ فَأُخَالِطُ الرَّجُلَ فَأَرَى لَهُ حُسْنَ السَّمْتِ وَحُسْنَ الْخُلُقِ وَكَثْرَةَ أَمَانَةٍ ثُمَّ أُفَتِّشُهُ فَأَتَبَيَّنُهُ عَنْ عَدَاوَتِكُمْ وَأُخَالِطُ الرَّجُلَ فَأَرَى مِنْهُ سُوءَ الْخُلُقِ وَقِلَّةَ أَمَانَةٍ وَزَعَارَّةً ثُمَّ أُفَتِّشُهُ فَأَتَبَيَّنُهُ عَنْ وَلايَتِكُمْ فَكَيْفَ يَكُونُ ذَلِكَ فَقَالَ لِي أَ مَا عَلِمْتَ يَا ابْنَ كَيْسَانَ أَنَّ الله عَزَّ وَجَلَّ أَخَذَ طِينَةً مِنَ الْجَنَّةِ وَطِينَةً مِنَ النَّارِ فَخَلَطَهُمَا جَمِيعاً ثُمَّ نَزَعَ هَذِهِ مِنْ هَذِهِ وَهَذِهِ مِنْ هَذِهِ فَمَا رَأَيْتَ مِنْ أُولَئِكَ مِنَ الأمَانَةِ وَحُسْنِ الْخُلُقِ وَحُسْنِ السَّمْتِ فَمِمَّا مَسَّتْهُمْ مِنْ طِينَةِ الْجَنَّةِ وَهُمْ يَعُودُونَ إِلَى مَا خُلِقُوا مِنْهُ وَمَا رَأَيْتَ مِنْ هَؤُلاءِ مِنْ قِلَّةِ الأمَانَةِ وَسُوءِ الْخُلُقِ وَالزَّعَارَّةِ فَمِمَّا مَسَّتْهُمْ مِنْ طِينَةِ النَّارِ وَهُمْ يَعُودُونَ إِلَى مَا خُلِقُوا مِنْهُ.',
      expectedEnglishStatus: 'segmented',
      expectedEnglishBodyPrefix: 'Once I said to the Imam,',
      expectedArabicStatus: 'segmented',
      expectedArabicBodyPrefix: 'قُلْتُ لَهُ جُعِلْتُ فِد',
    },
    {
      bookId: 'Al-Kafi-Volume-2-Kulayni',
      id: 50,
      url: 'https://www.thaqalayn-api.net/api/Al-Kafi-Volume-2-Kulayni/50',
      category: 'The Book of Belief and Disbelief',
      chapter: '13. The Fundamentals of Islam',
      englishText:
        '10. It is narrated from him (Ali ibn Ibrahim) from abu al-Jarud who has said the following: “Once I asked abu Ja’far (a.s.) ‘Do you know, O child of the Messenger of Allah that I love you ( Ahl al-Bayt). that 1 have disassociated myself from other people to associate with you only and that I support you ( Ahl al-Bayt )?’ The Imam said, ‘Yes, I know it.’ 1 then said, ‘I ask you to answer my question; my eyes are restricted, I walk very little and I am not able to visit you except every now and then.’ The Imam said, ‘What is your question?’ I then said, ‘What is the religion by which you obey Allah, the Most Majestic, the Most Holy, and the religion that your Ahl al-Bayt follow so that I will also obey Allah, the Most Majestic, the Most Holy, by the rules of your religion?’ The Imam said, ‘Although your introduction was brief, your question is a great question. By Allah, I will certainly teach you my religion and the religion of my ancestors by the rules of which we worship Allah, the Most Majestic, the Most Holy. It is to testify that no one deserves to be worshipped except Allah, that Muhammad (a.s.) is the Messenger of Allah, and that whatever (message) he has brought is from Allah. That it is obligatory to love and support those who support and love us ( Ahl al-Bayt ) and disassociate from our enemies. That it is obligatory to obey our commands, cherish the hope for the coming of the one from us who will rise with Divine Authority and to strive hard ( Ijtihad) for progress in the matters of religion and live a life of piety, warn’ (stay away from sins).”’ ',
      arabicText:
        '10ـ عَنْهُ عَنْ أَبِي الْجَارُودِ قَالَ قُلْتُ لأبِي جَعْفَرٍ (عَلَيهِ السَّلام) يَا ابْنَ رَسُولِ الله هَلْ تَعْرِفُ مَوَدَّتِي لَكُمْ وَانْقِطَاعِي إِلَيْكُمْ وَمُوَالاتِي إِيَّاكُمْ قَالَ فَقَالَ نَعَمْ قَالَ فَقُلْتُ فَإِنِّي أَسْأَلُكَ مَسْأَلَةً تُجِيبُنِي فِيهَا فَإِنِّي مَكْفُوفُ الْبَصَرِ قَلِيلُ الْمَشْيِ وَلا أَسْتَطِيعُ زِيَارَتَكُمْ كُلَّ حِينٍ قَالَ هَاتِ حَاجَتَكَ قُلْتُ أَخْبِرْنِي بِدِينِكَ الَّذِي تَدِينُ الله عَزَّ وَجَلَّ بِهِ أَنْتَ وَأَهْلُ بَيْتِكَ لأدِينَ الله عَزَّ وَجَلَّ بِهِ قَالَ إِنْ كُنْتَ أَقْصَرْتَ الْخُطْبَةَ فَقَدْ أَعْظَمْتَ الْمَسْأَلَةَ وَالله لأعْطِيَنَّكَ دِينِي وَدِينَ آبَائِيَ الَّذِي نَدِينُ الله عَزَّ وَجَلَّ بِهِ شَهَادَةَ أَنْ لا إِلَهَ إِلا الله وَأَنَّ مُحَمَّداً رَسُولُ الله (صَلَّى اللهُ عَلَيْهِ وآلِه) وَالإقْرَارَ بِمَا جَاءَ بِهِ مِنْ عِنْدِ الله وَالْوَلايَةَ لِوَلِيِّنَا وَالْبَرَاءَةَ مِنْ عَدُوِّنَا وَالتَّسْلِيمَ لأمْرِنَا وَانْتِظَارَ قَائِمِنَا وَالإجْتِهَادَ وَالْوَرَعَ.',
      expectedEnglishStatus: 'segmented',
      expectedEnglishBodyPrefix: 'Once I asked abu Ja’far ',
      expectedArabicStatus: 'segmented',
      expectedArabicBodyPrefix: 'قُلْتُ لأبِي جَعْفَرٍ (ع',
    },
    {
      bookId: 'Al-Kafi-Volume-2-Kulayni',
      id: 250,
      url: 'https://www.thaqalayn-api.net/api/Al-Kafi-Volume-2-Kulayni/250',
      category: 'The Book of Belief and Disbelief',
      chapter: '47. Patience',
      englishText:
        '10. Muhammad ibn Yahya has narrated from Ahmad ibn Muhammad ibn ‘Isa from Ali ibn al-Hakam from Sama’a ibn Mehran who has said the following: “Once abu al-Hassan (a.s.) said to me, ‘What is holding you back from performing Hajj?’ I said, ‘May Allah keep my soul in service for your cause, I am indebted a great deal and my properties are gone. It is my debt that is holding me down and is worse than the loss of my properties. If someone from our people does not help me out I will not be able to do it myself.’ The Imam said, ‘If you exercise patience you will be envied, otherwise Allah will execute his measures whether you agree or not.’” ',
      arabicText:
        '10ـ مُحَمَّدُ بْنُ يَحْيَى عَنْ أَحْمَدَ بْنِ مُحَمَّدِ بْنِ عِيسَى عَنْ عَلِيِّ بْنِ الْحَكَمِ عَنْ سَمَاعَةَ بْنِ مِهْرَانَ عَنْ أَبِي الْحَسَنِ (عَلَيهِ السَّلام) قَالَ قَالَ لِي مَا حَبَسَكَ عَنِ الْحَجِّ قَالَ قُلْتُ جُعِلْتُ فِدَاكَ وَقَعَ عَلَيَّ دَيْنٌ كَثِيرٌ وَذَهَبَ مَالِي وَدَيْنِيَ الَّذِي قَدْ لَزِمَنِي هُوَ أَعْظَمُ مِنْ ذَهَابِ مَالِي فَلَوْ لا أَنَّ رَجُلاً مِنْ أَصْحَابِنَا أَخْرَجَنِي مَا قَدَرْتُ أَنْ أَخْرُجَ فَقَالَ لِي إِنْ تَصْبِرْ تُغْتَبَطْ وَإِلا تَصْبِرْ يُنْفِذِ الله مَقَادِيرَهُ رَاضِياً كُنْتَ أَمْ كَارِهاً.',
      expectedEnglishStatus: 'segmented',
      expectedEnglishBodyPrefix: 'Once abu al-Hassan (a.s.',
      expectedArabicStatus: 'segmented',
      expectedArabicBodyPrefix: 'قُلْتُ جُعِلْتُ فِدَاكَ ',
    },
    {
      bookId: 'Al-Kafi-Volume-2-Kulayni',
      id: 500,
      url: 'https://www.thaqalayn-api.net/api/Al-Kafi-Volume-2-Kulayni/500',
      category: 'The Book of Belief and Disbelief',
      chapter: '66. Fairness and Justice',
      englishText:
        '5. It is narrated from him (narrator of the Hadith above) from ‘Uthman ibn ‘Isa from ‘Abd Allah ibn Muskan from Muhammad ibn Muslim from abu ‘Abd Allah Who has said the following: “Three people of all creatures will be the closest to Allah, the Most Majestic, the Most Holy, on the Day of Judgment until all accounting is finished: a man whose power does not lead him in anger to do injustice to his subjects, a man who mediates between two people and does not lean toward anyone of them even to the size of a grain of bailey (needle’s head), and a man who speaks the truth regardless, it is for or against his own self.” ',
      arabicText:
        '5ـ عَنْهُ عَنْ عُثْمَانَ بْنِ عِيسَى عَنْ عَبْدِ الله بْنِ مُسْكَانَ عَنْ مُحَمَّدِ بْنِ مُسْلِمٍ عَنْ أَبِي عَبْدِ الله (عَلَيهِ السَّلام) قَالَ ثَلاثَةٌ هُمْ أَقْرَبُ الْخَلْقِ إِلَى الله عَزَّ وَجَلَّ يَوْمَ الْقِيَامَةِ حَتَّى يَفْرُغَ مِنَ الْحِسَابِ رَجُلٌ لَمْ تَدْعُهُ قُدْرَةٌ فِي حَالِ غَضَبِهِ إِلَى أَنْ يَحِيفَ عَلَى مَنْ تَحْتَ يَدِهِ وَرَجُلٌ مَشَى بَيْنَ اثْنَيْنِ فَلَمْ يَمِلْ مَعَ أَحَدِهِمَا عَلَى الآخَرِ بِشَعِيرَةٍ وَرَجُلٌ قَالَ بِالْحَقِّ فِيمَا لَهُ وَعَلَيْهِ.',
      expectedEnglishStatus: 'segmented',
      expectedEnglishBodyPrefix: 'Three people of all crea',
      expectedArabicStatus: 'segmented',
      expectedArabicBodyPrefix: 'ثَلاثَةٌ هُمْ أَقْرَبُ ا',
    },
    {
      bookId: 'Al-Amali-Mufid',
      id: 1,
      url: 'https://www.thaqalayn-api.net/api/Al-Amali-Mufid/1',
      category: 'The First Assembly',
      chapter: '1. Registering Good Deeds',
      englishText:
        '1. The grand Shaikh al-Mufid Abu Abdillah Muhammad ibn Muhammad ibn al-Nu’man, may Allah continue to bless him with His protection and beneficence today said: Abul Hasan Ahmed ibn Muhammad ibn al-Hasan ibn al-Walid reported to me from his father Muhammad ibn al-Hasan, from Muhammad ibn al-Hasan al Saffar, from Ahmed ibn Muhammad ibn Isa, from Muhammad ibn Khalid, from Ibn Hammad, from Abu Jamilah, from Jabir ibn Yazeed that Abu Ja’far Muhammad al-Baqir, peace be upon him, reported from his father that: "Surely, the Angel appointed to the servant (of Allah) records (everything) in his books of deeds. So, register a good deed at its beginning and at its end, (so that) Allah may forgive you that which transpires in between."',
      arabicText:
        '1 - حدثنا الشيخ الأجل المفيد أبو عبد الله محمد بن محمد بن النعمان أدام الله حراسته وتوفيقه في هذا اليوم، قال: أخبرني أبو الحسن أحمد بن محمد بن الحسن بن الوليد، عن أبيه محمد بن الحسن، عن محمد بن الحسن الصفار، عن أحمد بن محمد بن عيسى، عن محمد بن خالد، عن ابن حماد ، عن أبي جميلة، عن جابر بن يزيد، عن أبي جعفر محمد الباقر، عن أبيه عليهما السلام، قال: إن الملك الموكل بالعبد يكتب في صحيفته  أعماله، فأملوا [في] أولها [خيرا] و [في] آخرها خيرا يغفر لكم ما بين ذلك . ',
      expectedEnglishStatus: 'segmented',
      expectedEnglishBodyPrefix: 'Surely, the Angel appoin',
      expectedArabicStatus: 'segmented',
      expectedArabicBodyPrefix: 'إن الملك الموكل بالعبد ي',
    },
    {
      bookId: 'Al-Amali-Mufid',
      id: 2,
      url: 'https://www.thaqalayn-api.net/api/Al-Amali-Mufid/2',
      category: 'The First Assembly',
      chapter: '2. Condition for the Acceptance of Acts of Devotion.',
      englishText:
        '2. He said: Abul Hasan ‘Ali ibn Muhammad ibn Al-Zubair al-Kufi reported to me, with permission to report from Abul Hasan ‘Ali ibn Faddhal, who reported from ‘Ali ibn Asbat who reported from Muhammad ibn Yahya, the brother of Mughallas, from al-Ula ibn Razin, from Muhammad ibn Muslim, from one of the two (Imams), peace be upon them, saying that: I told him: "We see a man deeply engrossed in the acts of devotion, humble and trying his best (to please Allah), yet he is opposed to you. Does that benefit him anything?" He said: "O Muhammad, the similitude of us Ahlul Bayt is like that of a household among Banu Israel, of whom whoever strived devotedly for forty nights, his prayer was answered." Among them there was one who strenuously worshipped for forty nights and his prayer went unanswered. So he came to Isa, son of Maryam, peace be upon him, complaining about the situation he was in, and beseeching him to pray for him. So Isa made ablutions, and prayed. Allah revealed unto him: "O Isa, surely, this servant of mine came through a gate other than the one through which I am reached. He prayed while his heart had doubts about you. So, (even) if he called upon me till his neck were severed and his fingers fell apart, I would not answer him." Then Isa approached him and said: "You call upon your Lord while your heart doubts His Prophet?" He said: "O Spirit of Allah, and His word, by Allah, it was like what you said. Now, please pray unto Him to remove that from me." Then Isa prayed (for him) and Allah accepted it from him, and he was again reverted to his household. Similar is the case of us Ahlul Bayt. Allah does not accept the acts of devotion from a servant who doubts about us.',
      arabicText:
        '2 - قال: أخبرني أبو الحسن علي بن محمد بن الزبير الكوفي  إجازة، قال: حدثنا أبو الحسن علي بن الحسن بن فضال، قال: حدثنا علي بن أسباط، عن محمد بن يحيى  أخي مغلس، عن العلاء بن رزين، عن محمد بن مسلم، عن أحدهما عليهما السلام: قال: قلت له: إنا نرى الرجل من المخالفين عليكم له عبادة واجتهاد وخشوع، فهل ينفعه ذلك شيئا؟. فقال: يا محمد إنما مثلنا أهل البيت مثل  أهل بيت كانوا في بني إسرائيل، وكان لا يجتهد أحد منهم أربعين ليلة إلا دعا فأجيب، وإن رجلا منهم اجتهد أربعين ليلة ثم دعا فلم يستجب له فأتى عيسى ابن مريم عليه السلام يشكو إليه ما هو فيه، ويسأله الدعاء له. فتطهر عيسى وصلى ثم دعا فأوحى الله إليه: يا عيسى إن عبدي أتاني من غير الباب الذي أوتي منه، إنه دعاني وفي قلبه شك منك، فلو دعاني حتى ينقطع عنقه وتنتثر أنامله  ما استجبت له. فالتفت عيسى عليه السلام فقال: تدعو ربك  وفي قلبك شك من نبيه؟ قال: يا روح الله وكلمته قد كان والله ما قلت، فاسأل الله أن يذهب به عني، فدعا له عيسى عليه السلام، فتقبل الله منه وصار في حد أهل بيته، كذلك نحن أهل البيت لا يقبل الله عمل عبد وهو يشك فينا . ',
      expectedEnglishStatus: 'segmented',
      expectedEnglishBodyPrefix: 'We see a man deeply engr',
      expectedArabicStatus: 'segmented',
      expectedArabicBodyPrefix: 'قلت له: إنا نرى الرجل من',
    },
    {
      bookId: 'Al-Amali-Mufid',
      id: 20,
      url: 'https://www.thaqalayn-api.net/api/Al-Amali-Mufid/20',
      category: 'The Second Assembly',
      chapter: '8. Master Herein, Master Hereafter',
      englishText:
        '8. He said: Abul Hasan Muhammad ibn al-Muzaffar reported to me from Muhammad ibn Jurair, who reported from Ahmad ibn Ismail who reported from Abdul al-Razzaq ibn Hammam, who reported from Mu’mar, from al-Zuhari, from Ubaidullah ibn Abdullah ibn Utbah, from Abdullah ibn Abbas, may Allah bless him with mercy, who said: The Prophet, peace be upon him and his progeny, looked at ‘Ali ibn Abi Talib and said: "(Here is) the master herein, and the master hereinafter."',
      arabicText:
        '8 - قال: أخبرني أبو الحسن محمد بن المظفر، قال: حدثنا محمد بن جرير ، قال: حدثني أحمد بن إسماعيل، عن عبد الرزاق بن همام قال: أخبرنا معمر ، عن الزهري، عن عبيد الله بن عبد الله بن عتبة، عن عبد الله بن عباس رحمه الله قال: نظر النبي صلى الله عليه وآله إلى علي بن أبي طالب عليه السلام فقال: سيد في الدنيا وسيد في الآخرة.',
      expectedEnglishStatus: 'segmented',
      expectedEnglishBodyPrefix: '(Here is) the master her',
      expectedArabicStatus: 'segmented',
      expectedArabicBodyPrefix: 'نظر النبي صلى الله عليه ',
    },
    {
      bookId: 'Al-Amali-Mufid',
      id: 40,
      url: 'https://www.thaqalayn-api.net/api/Al-Amali-Mufid/40',
      category: 'Fourth Assembly',
      chapter: '9. Spare your speech',
      englishText:
        '9. He said: Abu Bakr Muhammad ibn Umar ibn Salim reported to me from Abul Abbas Ahmad ibn Muhammad ibn Saeed, who reported from Ahmad ibn Yusuf, who reported from Muhammad ibn Yazid who reported from Ahmad ibn Rizq, from Abu Ziyad al-Fuqaymi, from Abu Abdillah, Ja’far ibn Muhammad (as), from his father (as), from ‘Ali ibn al-Husayn (as) who reported that: The Prophet, peace be upon him and his progeny, said: "When you see a person not engaging in a purposeless chatter, then that is the sign of his excellent (understanding of) Islam."',
      arabicText:
        '9 - قال: أخبرني أبو بكر محمد بن عمر بن سالم  قال: حدثنا أبو العباس أحمد بن محمد بن سعيد قال: حدثنا أحمد بن يوسف قال: حدثنا محمد بن يزيد  قال: حدثنا أحمد بن رزق، عن أبي زياد الفقيمي، عن أبي عبد الله جعفر بن محمد، عن أبيه، عن علي بن الحسين عليهم السلام قال: قال رسول الله صلى الله عليه وآله وسلم: من حسن إسلام المرء تركه الكلام فيما لا يعنيه . ',
      expectedEnglishStatus: 'segmented',
      expectedEnglishBodyPrefix: 'When you see a person no',
      expectedArabicStatus: 'segmented',
      expectedArabicBodyPrefix: 'قال رسول الله صلى الله ع',
    },
    {
      bookId: 'Al-Amali-Mufid',
      id: 120,
      url: 'https://www.thaqalayn-api.net/api/Al-Amali-Mufid/120',
      category: 'Twelfth Assembly',
      chapter: '7. On Free Will and Divine Intervention',
      englishText:
        '7. He said: Abul Hasan ‘Ali ibn Malik al-Nahwi reported to me from Muhammad ibn al-Fadhl, who reported from Abu Abdillah Muhammad ibn Ahmed ibn Ibrahim al-Katib who reported from Yamoot ibn al-Muzarra’, who reported from Isa ibn Ismail who reported from Al-Asma’ee who reported from Isa ibn Amru that Dhur Rummah, the poet, believed that there was no divine intervention in the acts. And Ibn al-Ajjaj believed otherwise. One day, they were together at the governor of Basrah, Bilal ibn Abi Bardah, who knew of the difference in their beliefs, so he instigated a debate between them. Ro’bah (i.e. Ibn al-Ajjaj) said: "By Allah, a bird does not find out its nesting place and a predator does not find its victim’s hiding place, except by that which has been destined by Allah." So, Dhur Rummah replied him:"By Allah, it is not Allah Who guides a wolf to run away with a poor, afflicted man’s milker." Ro’bah said: "Then, did the wolf snatch it away by the will of Allah or by its own will?" Dhur Rummah said: "Of course, (the wolf snatched it away) by its own will and desire." Ro’bah said: "That, By Allah, is a lie imputed against the wolf." Dhur Rummah retorted: "By Allah, imputing a lie against the wolf is lesser (evil) than imputing a lie against the Creator of the wolf." He (i.e. Sheikh al-Mufid) said: Then Abul Hasan ‘Ali ibn Malik al-Nahwi recited for me the verses by Mahmood al-Warraq, following the above narration: "I am censured (because) I did not commit sins by ignorance, Nor were they the doing of the other, nor mine, And I did not do so because of my insolence towards Allah, Nor because my sensitivity did not get the better of my ignorance, I committed them with favourable expectation of the forgiveness, From the One Who is peerless in His graces and favours, So, if my good expectations are confirmed by Him, Then in that grace is included everyone like me, And if He subjects me to the chastisement, Then that has come to me by way of justice."',
      arabicText:
        '7 - قال: حدثنا أبو الحسن علي بن مالك النحوي قال: حدثنا محمد بن الفضل قال: حدثنا أبو عبد الله محمد بن أحمد بن إبراهيم الكاتب قال: حدثنا يموت بن المزرع  قال: حدثنا عيسى بن إسماعيل قال: حدثنا الأصمعي قال: حدثنا عيسى بن عمر قال: كان ذو الرمة الشاعر  يذهب إلى النفي في الأفعال، وكان رؤبة بن العجاج  يذهب إلى الاثبات فيها، فاجتمعا في يوم من أيامهما عند بلال بن أبي بردة وهو والي البصرة، وبلال يعرف ما بينهما من الخلاف، فحضهما على المناظرة فقال رؤبة: والله ما يفحص طايرا أفحوصا، ولا يقرمص سبع قرموصا  إلا كان ذلك بقضاء الله وقدره. فقال له ذو الرمة: والله ما أذن الله للذئب أن يأخذ حلوبة عالة عيائل ضرائك . فقال له رؤبة: أفبمشيئته أخذها أم بمشيئة الله؟ فقال: ذو الرمة: بل بمشيئته وإرادته. فقال رؤبة: هذا والله الكذب على الذئب ! فقال ذو الرمة: والله الكذب على الذئب أهون من الكذب على رب الذئب . فقال : وأنشدني أبو الحسن علي بن مالك النحوي في أثر هذا الحديث لمحمود الوراق: أعاذل  لم آت الذنوب على جهل * ولا أنها من فعل غيري ولا فعلي ولا جرأة مني على الله جئتها * ولا أن جهلي لا يحيط به عقلي ولكن يحسن الظن مني بعفو من * تفرد بالصنع الجميل وبالفضل فإن صدق الظن الذي قد ظننته * ففي فضله ما صدق الظن من مثلي وإن نالني منه العقاب فإنما * أتيت من الإنصاف في الحكم والعدل ',
      expectedEnglishStatus: 'segmented',
      expectedEnglishBodyPrefix: 'By Allah, a bird does no',
      expectedArabicStatus: 'segmented',
      expectedArabicBodyPrefix: 'كان ذو الرمة الشاعر يذهب',
    },
    {
      bookId: 'Al-Amali-Mufid',
      id: 241,
      url: 'https://www.thaqalayn-api.net/api/Al-Amali-Mufid/241',
      category: 'Twenty Third Assembly',
      chapter: '37. Do not delay doing good',
      englishText:
        '37. And with the foregoing chains of narration from ‘Ali ibn Mahzyar, from ‘Ali ibn Hadeed, from ‘Ali ibn al-Nu’man, from Hamzah ibn Hamran who said: I heard Abu Abdillah, peace be upon him, say: "Whenever anyone of you is determined to do good, then he should not delay doing it. For it might so be that a slave of Allah offered prayers or kept a day’s fast and then he is told: Do whatever you desire after this, for I have forgiven you."',
      arabicText:
        '37 - وبالإسناد الأول عن علي بن مهزيار، عن علي بن حديد، عن علي بن النعمان، عن حمزة بن حمران قال: سمعت أبا عبد الله عليه السلام يقول: إذا هم أحدكم بخير فلا يؤخره، فإن العبد ربما صلى الصلاة وصام اليوم ، فيقال له: اعمل ما شئت بعدها فقد غفر [الله] لك . ',
      expectedEnglishStatus: 'segmented',
      expectedEnglishBodyPrefix: 'Whenever anyone of you i',
      expectedArabicStatus: 'segmented',
      expectedArabicBodyPrefix: 'سمعت أبا عبد الله عليه ا',
    },
    {
      bookId: 'Al-Amali-Saduq',
      id: 2,
      url: 'https://www.thaqalayn-api.net/api/Al-Amali-Saduq/2',
      category: 'Content',
      chapter:
        '1. The First Assembly, which is Friday, Twelve Nights Remaining in Rajab, 367 AH.',
      englishText:
        'Al-Hasan b. Muhammad b. al-Hasan b. Isma`iI al-Sakuni narrated to me in his house in Kufa. He said: Ibrahim b. Muhammad b. Yahya al-Nisapuri narrated to me. He said: Abu Ja`far b. al-Siri and Abu Nasr b. Musa b. Ayyub al-Khilal narrated to me. He said: `Ali b. Sa`id narrated to me. He said: Damra b. Shawdhab narrated to me from Matar from Shahr b. Hawshab from Abu Hurayra. [Abu Hurayra] said: Whomever fasts the eighteenth of Dhul Hijja, Allah records for him sixty months; and it is the day of Ghadir Khumm, when the Messenger of Allah (s) took the hand of `Ali b. Abi Talib (as) and said: “O people! Am I not more of a master over the believers [than they are over themselves]?” They said: “Yes, O Messenger of Allah.” He said: “For whomever I am a master, `Ali is his master.” So `Umar said to him: “Bravo, bravo, O son of Abi Talib! You have become my master and the master of every Muslim.” Then, Allah revealed, “This day I have perfected your religion for you …” (5:3)',
      arabicText:
        'حدثنا الحسن بن محمد بن الحسن بن إسماعيل السكوني في منزله بالكوفة، قال: حدثني إبراهيم بن محمد بن يحيى النيسابوري، قال: حدثنا أبو جعفر ابن السري وأبو نصر بن موسى بن أيوب الخلال، قال: حدثنا علي بن سعيد، قال: حدثنا ضمرة بن شوذب، عن مطر، عن شهر بن حوشب، عن أبي هريرة، قال: من صام يوم ثمانية عشر من ذي الحجة، كتب الله له صيام ستين شهرا، وهو يوم غدير خم، لما أخذ رسول الله (صلى الله عليه وآله) بيد علي بن أبي طالب (عليه السلام) وقال: يا أيها الناس، ألست أولى بالمؤمنين؟ قالوا: نعم يا رسول الله، قال: من كنت مولاه فعلي مولاه، فقال له عمر: بخ بخ يا بن أبي طالب، أصبحت مولاي ومولى كل مسلم، فأنزل الله عز وجل: (اليوم أكملت لكم دينكم) (2).',
      expectedEnglishStatus: 'segmented',
      expectedEnglishBodyPrefix: 'O people! Am I not more ',
      expectedArabicStatus: 'segmented',
      expectedArabicBodyPrefix: 'من صام يوم ثمانية عشر من',
    },
    {
      bookId: 'Al-Amali-Saduq',
      id: 3,
      url: 'https://www.thaqalayn-api.net/api/Al-Amali-Saduq/3',
      category: 'Content',
      chapter:
        '1. The First Assembly, which is Friday, Twelve Nights Remaining in Rajab, 367 AH.',
      englishText:
        'Abu’l Qasim al-Hasan b. Muhammad al-Sakuni narrated to us. He said: Al-Hadrami narrated to us. He said: Yahya al-Hamani narrated to us. He said: Abu `Awana narrated to us from Abu Balaj from `Amr b. Maymun from Ibn `Abbas. He said: The Messenger of Allah (s) said: “`Ali is the master of every believer after me.”',
      arabicText:
        'حدثنا أبو القاسم الحسن بن محمد السكوني، قال: حدثنا الحضرمي، قال: حدثنا يحيى الحماني، قال: حدثنا أبو عوانة، عن أبي بلج، عن عمرو بن ميمون، عن ابن عباس، قال: قال رسول الله (صلى الله عليه وآله): علي ولي كل مؤمن بعدي.',
      expectedEnglishStatus: 'segmented',
      expectedEnglishBodyPrefix: '`Ali is the master of ev',
      expectedArabicStatus: 'segmented',
      expectedArabicBodyPrefix: 'قال رسول الله (صلى الله ',
    },
    {
      bookId: 'Al-Amali-Saduq',
      id: 20,
      url: 'https://www.thaqalayn-api.net/api/Al-Amali-Saduq/20',
      category: 'Content',
      chapter:
        '3. The Third Assembly, which is Friday, Five Days Remaining from Rajab, 367 AH.',
      englishText:
        'Muhammad b. `Ali (rh) narrated to us from his uncle Muhammad b. Abi al-Qasim from Muhammad b. `Ali al-Kufi from Muhammad b. Sinan from Ziyad b. al-Mundhir from Sa`id b. Jubayr from Ibn `Abbas. He said: The Messenger of Allah (s) said: Whoever opposes `Ali b. Abi Talib after me is a disbeliever, and whoever associates partners with him is a polytheist. Whoever loves him is a believer, and whoever hates him is a hypocrite. Whoever pursues what he leaves behind is in pursuit [of Paradise], whoever is at war with him is a traitor, and whoever turns away from him is in falsehood. `Ali is the light of Allah in His cities, and His Proof over the worshipers. `Ali is the Sword of Allah upon His enemies, and the inheritor of the knowledge of His prophets. `Ali is the exalted word of Allah, and the words of his enemies are lowly. `Ali is the Master of the Deputies, and the Deputy of the Master of Prophets. `Ali is the Commander of the Faithful, the Leader of the shining believers, and the Imam of the Muslims. Allah does not accept faith except in his wilaya and his obedience.',
      arabicText:
        'حدثنا محمد بن علي (رحمه الله)، عن عمه محمد بن أبي القاسم، عن محمد بن علي الكوفي، عن محمد بن سنان، عن زياد بن المنذر، عن سعيد بن جبير، عن ابن عباس، قال: قال رسول الله (صلى الله عليه وآله): المخالف على علي بن أبي طالب بعدي كافر، والمشرك به مشرك، والمحب له مؤمن، والمبغض له منافق، والمقتفي لاثره لاحق، والمحارب له مارق، والراد عليه زاهق، علي نور الله في بلاده، وحجته على عباد، علي سيف الله على أعدائه، ووارث علم أنبيائه، علي كلمة الله العليا، وكلمة أعدائه السفلى، علي سيد الاوصياء، ووصي سيد الانبياء، علي أمير المؤمنين، وقائد الغر المحجلين، وإمام المسلمين، لا يقبل الله الايمان إلا بولايته وطاعته (2).',
      expectedEnglishStatus: 'segmented',
      expectedEnglishBodyPrefix: 'The Messenger of Allah (',
      expectedArabicStatus: 'segmented',
      expectedArabicBodyPrefix: 'قال رسول الله (صلى الله ',
    },
    {
      bookId: 'Al-Amali-Saduq',
      id: 50,
      url: 'https://www.thaqalayn-api.net/api/Al-Amali-Saduq/50',
      category: 'Content',
      chapter:
        '9. The Ninth Assembly, which is Friday, the Seventeenth of Sha`ban, 367 AH.',
      englishText:
        'Abu Ja`far Muhammad b. `Ali b. al-Husayn b. Musa b. Babuwayh al-Qummi (rh) narrated to us. He said: al-Hasan b. `Abdullah b. Sa`id narrated to us. He said: `Abd al-`Aziz b. Yahya narrated to us. He said: Muhammad b. Sahl narrated to us. He said: `Abdullah b. Muhammad al-Balwi narrated to us. He said: Ibrahim b. `Abdullah narrated to me from his father from Zayd b. `Ali from his father from his grandfather from `Ali (as). He said: The masters of the people of this world are the generous; and [the masters] of the Hereafter are the pious.',
      arabicText:
        '1 - حدثنا الشيخ الفقيه أبو جعفر محمد بن علي بن الحسين بن موسى بن بابويه القمي (رحمه الله)، قال: حدثنا الحسن بن عبد الله بن سعيد، قال: حدثنا عبد العزيز ابن يحيى، قال: حدثنا محمد بن سهل، قال: حدثنا عبد الله بن محمد البلوي، قال: حدثني إبراهيم بن عبيد الله، عن أبيه، عن زيد بن علي، عن أبيه، عن جده، عن علي (عليهم السلام) قال: سادة الناس في الدنيا الاسخياء، وفي الآخرة الاتقياء (1).',
      expectedEnglishStatus: 'segmented',
      expectedEnglishBodyPrefix: 'The masters of the peopl',
      expectedArabicStatus: 'segmented',
      expectedArabicBodyPrefix: 'سادة الناس في الدنيا الا',
    },
    {
      bookId: 'Al-Amali-Saduq',
      id: 200,
      url: 'https://www.thaqalayn-api.net/api/Al-Amali-Saduq/200',
      category: 'Content',
      chapter:
        '27. The Twenty-Seventh Assembly, which is Friday, the First of Muharram, 367 AH. He delivered it after he returned from the Shrine of al-Rida (as)',
      englishText:
        'Al-Husayn b. Ahmad b. Idris (rh) said: My father narrated to us from Ja`far b. Muhammad b. Malik. He said: Muhammad b. al-Husayn b. Zaid narrated to me. He said: Abu Ahmad Muhammad b. Ziyad narrated to us. He said: Ziyad b. al Mundhir narrated to us from Sa`id b. Jubayr from Ibn `Abbas.  He said: `Ali (as) said to the Messenger of Allah (s): O Messenger of Allah! Surely, do you love `Aqil a lot? He said: Yes, by Allah! I love him with two loves – out of love for him and out of love for the love of Abu Talib for him. Surely, his son shall be killed in the love of your son. The eyes of the believers shall shed tears over him and the angels made proximate shall pray over him.  Then, the Messenger of Allah (s) wept until his tears flowed onto his chest.  Then, he said: I complain to Allah regarding that which my progeny shall encounter after me.',
      arabicText:
        '200 / 3 - حدثنا الحسين بن أحمد بن إدريس (رحمه الله)، قال: حدثنا أبي، عن جعفر بن محمد بن مالك، قال حدثني محمد بن الحسين بن زيد، قال: حدثنا أبو أحمد محمد بن زياد، قال: حدثنا زياد بن المنذر، عن سعيد بن جبير، عن ابن عباس، قال: قال علي (عليه السلام) لرسول الله (صلى الله عليه وآله): يا رسول الله، إنك لتحب عقيلا؟ قال: إي والله إني لاحبه حبين: حبا له، وحبا لحب أبي طالب له، وإن ولده لمقتول في محبة ولدك، فتدمع عليه عيون المؤمنين، وتصلي عليه الملائكة المقربون. ثم بكى رسول الله (صلى الله عليه وآله) حتى جرت دموعه على صدره، ثم قال: إلى الله أشكو ما تلقى عترتي من بعدي (2).',
      expectedEnglishStatus: 'unsegmented',
      expectedArabicStatus: 'segmented',
      expectedArabicBodyPrefix: 'قال علي (عليه السلام) لر',
    },
    {
      bookId: 'Al-Amali-Saduq',
      id: 500,
      url: 'https://www.thaqalayn-api.net/api/Al-Amali-Saduq/500',
      category: 'Content',
      chapter:
        '51. The Fifty-First Assembly, the Assembly of Friday, the [Nineteenth] of Rabi` al-Awwal, 368 AH.',
      englishText:
        'Muhammad b. Ahmad b. `Ali b. Asad al-Asadi narrated to us. He said: Muhammad b. Abi Bakr al-Wasiti narrated to us. He said: `Abdullah b. Yusuf al-Jarudi narrated to us. He said: Abu Ishaq al-Fazari narrated to us from Sufyan al-Thawri and al-A`mash from `Abdullah b. al-Sa’ib from Zadhan from `Abdullah b. Mas`ud. He said: The Messenger of Allah (s) said: For Allah, there are angels who visit the Earth who deliver the salaam of my Nation to me.',
      arabicText:
        '11 - حدثنا محمد بن أحمد بن علي بن أسد الاسدي، قال: حدثنا محمد بن أبي بكر الواسطي، قال: حدثنا عبد الله بن يوسف الجارودي، قال: حدثنا أبو إسحاق الفزاري، عن سفيان الثوري والاعمش، عن عبد الله بن السائب، عن زاذان، عن عبد الله بن مسعود، قال: قال رسول الله (صلى الله عليه وآله): إن لله ملائكة سياحين في الارض يبلغوني عن أمتي السلام (3).',
      expectedEnglishStatus: 'segmented',
      expectedEnglishBodyPrefix: 'The Messenger of Allah (',
      expectedArabicStatus: 'segmented',
      expectedArabicBodyPrefix: 'قال رسول الله (صلى الله ',
    },
    {
      bookId: 'Uyun-akhbar-al-Rida-Volume-1-Saduq',
      id: 2,
      url: 'https://www.thaqalayn-api.net/api/Uyun-akhbar-al-Rida-Volume-1-Saduq/2',
      category: 'Content',
      chapter: '1. Why Is Ali Ibn Musa (s) Called al-Ridha',
      englishText:
        '1-1 My father, Muhammad ibn Musa ibn al-Motawakkil, Muhammad ibn Ali ibn Majiluwayh, Ahmad ibn Ali ibn Ibrahim ibn Hashem; Al-Hussein ibn Ibrahim Natanat; Ahmad ibn Ziyad ibn Ja’far al-Hamadani; Al-Hussein ibn Ibrahim ibn Hisham al-Mokattib, and Ali ibn Abdullah - may God be pleased with them all - narrated that Ali ibn Ibrahim ibn Hashem quoted on the authority of his father that Ahmad ibn Muhammad ibn Abi Nasr al-Bezanti told Abi Ja’far Muhammad ibn Ali ibn Musa (s), “Some of your opponents think that Al-Ma’mun called your father Al-Ridha (s) that means ‘acceptable’ or ‘liked’ since he liked your father and chose him to be his crown-prince. Imam Al-Jawad (s) said, “No, by God, they are liars. God the Almighty the Sublime named him Al-Ridha (s) since he was accepted by God the Almighty in His Heavens , and he was accepted by his Prophet (s) and the Imams (s) that followed the Prophet (s) on His Earth.” Al-Bezanti said, “Were not your father and grandfathers accepted by God, the Prophet and the Imams?” Imam Al-Jawad (s) said, “Yes, they were.” He then asked, “Why then only was your father called Al-Ridha and they were not?” Then Imam Al-Jawad (s) said, “That is because his friends and followers as well as his opponents accepted him, while this was never the case for my forefathers. Therefore, he is the only one who is called Al-Ridha.”',
      arabicText:
        '1 - حَدَّثَنا أَبي وَمُحَمَّدُ بْنِ مُوسَى بْنِ المُتَوَكِّل؛ وَمُحَمَّدُ بْنِ عَلِيِّ ماجِيلَوَيْه؛ وَأحْمَدُ بْنِ على بن إِبْراهيمَ بْنِ هاشِم؛ وَالحُسَيْنُ بْنُ إِبْراهيم ناتانَةَ؛ وَأَحْمَدُ بْنِ زِيادِ بْنِ جَعْفَر الْهَمَذانيُّ؛ وَالحُسَيْنُ بْنِ إِبْراهيمَ بْنِ هشام المُكَتَّبُ؛ وَعَلِيُّ بْنِ عَبْدِاللَّهِ الْوَرَّاقُ - رَضِيَ اللَّهُ عَنْهُمْ جَمِيعاً - قالُوا: حَدَّثَنا عَلِيُّ بْنُ إِبراهيمَ بْنِ هاشِم، عَنْ أَبيهِ، عَنْ أَحْمَدِ بْنِ مُحَمَّدِ بْنِ أَبي نَصْرِ البِزَنْطِيِّ قالَ: قُلتُ لأَبِي جَعْفَرٍ مُحَمَّدِ بْنِ مُوسَى‏ عَلَيْهِمُ السَّلاَمُ: إِنَّ قَوْماً مِنْ مُخالِفِيكُمْ يَزْعُمُونَ أَنَّ أَباكَ إِنَّما سَمَّاهُ الْمَأمُون الرِّضا عَلَيْهِ السَّلامُ لَمّا رَضِيَهُ لِوِلايَةِ عَهْدِهِ فَقالَ: كَذَبُوا وَاللَّهِ وَفَجَرُوا، بَلِ اللَّهُ تَبارَكَ وَتَعالى‏ سَمَّاهُ الرِّضا عَلَيْهِ السَّلامُ ، لأَنَّهُ كانَ رضىِ لِلَّهِ عَزَّ وَجَلَّ فِي سَمائِهِ، وَرَضِىَ لِرَسُولِهِ وَالأَئِمَّةِ مِنْ بَعْدِهِ - صَلَواتُ اللَّه عَلَيْهِم - فِي أَرْضِهِ، قالَ فَقُلْتُ لَهُ: أَلَمْ يَكُنْ كُلُّ واحِدٍ مِنْ آبائِكَ الماضِينَ عَلَيْهِمُ السَّلاَمُ رَضِىَ لِلَّهِ تَعالى‏ وَلِرَسُولِهِ وَالأَئِمَّةِ عَلَيْهِمُ السَّلاَمُ فَقالَ: بَلى‏، فَقُلْتُ: فَلِمَ سُمِّيَ أَبُوكَ مِنْ بَيْنِهِم الرِّضا عَلَيْهِ السَّلامُ ؟ قالَ: لأَنَّهُ رَضِيَ بِهِ الُْمخالِفُونَ مِنْ أَعْدائِهِ كَما رَضِيَ بِهِ الْمُوافِقُونَ مِنْ أَوْلِيائِهِ وَلَمْ يَكُنْ ذلِكَ لأَحَدٍ مِنْ آبائِهِ عَلَيْهِمُ السَّلاَمُ، فَلِذلِكَ سُمِّيَ مِنْ بَيْنِهِمُ عَلَيْهِمُ السَّلاَمُ الرِّضا.',
      expectedEnglishStatus: 'segmented',
      expectedEnglishBodyPrefix: 'Some of your opponents t',
      expectedArabicStatus: 'segmented',
      expectedArabicBodyPrefix: 'قُلتُ لأَبِي جَعْفَرٍ مُ',
    },
    {
      bookId: 'Uyun-akhbar-al-Rida-Volume-1-Saduq',
      id: 3,
      url: 'https://www.thaqalayn-api.net/api/Uyun-akhbar-al-Rida-Volume-1-Saduq/3',
      category: 'Content',
      chapter: '1. Why Is Ali Ibn Musa (s) Called al-Ridha',
      englishText:
        '1-2 Ali ibn Ahmad ibn Muhammad ibn Imran ad-Daqqaq - with whom God may be pleased - narrated that Muhammad ibn Abi Abdullah al-Kufiquoted on the authority of Sahil ibn Ziyad al-Adami, on the authority of Abdul Azeem ibn Abdullah Al-Hassani, on the authority of Soleiman ibn Hafs al-Marwazy that Imam Al-Kadhim (s) used to call his son Al-Ridha and said, ‘Call my son, Al-Ridha’, or ‘I called my son Al-Ridha.’ When he talked to his son Al-Ridha, he called him Abul Hassan (that is the same as Abul Hassan or Abil Hassan).',
      arabicText:
        '2 - حَدَّثَنا عَلِيِّ بْنِ أَحْمَدَ بْنِ مُحَمَّدِ بْنِ عِمْرانَ الدَّقَّاق رَضِىَ اللهُ عَنْهُ قالَ: حَدَّثَنا مُحَمَّدُ بْنِ أَبي عَبْدِاللَّهِ الكُوفِيُ عَنْ سَهْلِ بْنِ زِيادِ الأَدَمِيِ عَنْ عَبْدِالعَظِيم الْحَسَنِيِّ عَنْ سُلَيْمانَ بْنِحَفْصٍ الْمَرْوَزِيِّ قالَ: كانَ مُوسَى بْنُ جَعْفَرِ بْنِ مُحَمَّدِ بْنِ عَلىِّ بْنِ الحُسَيْنِ بْنِ عَلىِّ بْنِ أَبي طالِب عَلَيْهِمُ السَّلاَمُ يُسَمِّي وَلَدَهُ عَلِيّاً عَلَيْهِ السَّلامُ، الرِّضا وَكانَ يَقُولُ: «اُدْعُوا لِي وَلَدِيَ الرِّضا» وَ«قُلتُ لِوَلَدِيَ الرِّضا» وَ«قالَ لِي وَلَدِيَ الرِّضا» وَإِذا خاطَبَهُ قالَ: «يا أَبَا الحَسَنِ».',
      expectedEnglishStatus: 'unsegmented',
      expectedArabicStatus: 'segmented',
      expectedArabicBodyPrefix: 'كانَ مُوسَى بْنُ جَعْفَر',
    },
    {
      bookId: 'Uyun-akhbar-al-Rida-Volume-1-Saduq',
      id: 40,
      url: 'https://www.thaqalayn-api.net/api/Uyun-akhbar-al-Rida-Volume-1-Saduq/40',
      category: 'Content',
      chapter: '5. On Musa Ibn Ja’far’s Will',
      englishText:
        '5-2 (The author of the book narrated) my father - may God be pleased with him - narrated that Ahmad ibn Idris quoted on the authority of Muhammad ibn Abis Sahban, on the authority of Safwan ibn Yahya, on the authority of Abdurrahman ibn al-Hajjaj, “Abul Hassan (s) sent me the Commander of the Faithful’s (s) will and the list of endowments of his father (s) by Abu Ismail Mosadef (Imam Kadhim’s slave), and indicated the list of endowments of Ja’far ibn Muhammad (s) and his own as follows, ‘In the Name of God, the Beneficent the Merciful. This is the list of what Musa ibn Ja’far endows. He endows his land located in such and such places. The boundaries of the land are so and so. All the land, the date palms, parts of it that are not constructed, the water in it, its corners, the water right and the turn for its use of water, and every other right at its heights and its pastures, all its existing facilities , its yard and its streams; its cultivated and its dry parts are endowed by Musa ibn Ja’far to his children - male or female. The caretaker in charge of this land will subtract the expenses for its maintenance and development from its income - other than the income from thirty of its trees that will be divided among the poor people of the village. He will divide this income between the children of Musa ibn Ja’far . Each boy will be given twice that of each girl. The payments to each of the daughters of Musa ibn Ja’far who gets married will be cut-off until she loses her husband in which case her share will be like that of unmarried girls. Whenever one of the children of Musa dies their children will receive their father’s share - each boy will receive double the amount that each girl receives just as Musa has determined for his own children. Whenever one dies and does not have any children, then his share will be added to the others’ share. His daughter’s children will not receive any share unless their fathers are from my descendants. No one has any share in this as long as I have some descendants. If they all die and no one is left, then the income from these endowments will be paid to my brothers and sisters as long as they are living based on the same conditions that I stated for my children and my descendants. If all my brothers and sisters die, then the income from this endowment will be paid to my paternal brothers (uncles) and sisters (aunts) and their descendants as long as there is anyone. If none of these relations live, then the income from this endowment will be paid to my relatives and close friends - whoever is closest to me until the time when God the Almighty inherits whatever He will inherit. He is the best inheritor. Musa ibn Ja’far endowed thisproperty without any doubt in perfect health in a just and non-revokable manner to seek God’s pleasure and the blessings of the Hereafter. No believer who has faith in God and the Resurrection Day is allowed to sell it, buy it, donate it to someone, or change its stated conditions, until the life of man and whatever is on the Earth is over, and God inherits it. This endowment is trusted to Ali and Ibrahim. Whenever one of them dies, Al-Qasim will take his place. If anyone of these two dies, then al-Abbas will take his place. If anyone of these two dies, then the oldest son will take his place. If only one person of my generation is left, then he will be in charge of his endowment.’”The narrator of this tradition said, “Abul Hassan (s) said, ‘My father gave a higher priority to Isma’il over al-Abbas, even though he is younger than him.’”',
      arabicText:
        '2 - حَدَّثَنا أَبي رَضِىَ اللهُ عَنْهُ قالَ: حَدَّثَنا أَحْمَدُ بْنُ إِدْرِيسَ، عَنْ مُحَمَّدِ بْنِ أَبي الصُّهبانِ، عَنْ صَفْوانَ بْنِ يَحْيَى، عَنْ عَبْدِ الرَّحْمن بْنِ الحَجَّاجِ قالَ: بَعَثَ إِلَىَّ أَبُو الحَسَن‏ عَلَيْهِ السَّلامُ بِوَصِيَّةِ أَمِيرِ الْمُؤْمِنين‏ عَلَيْهِ السَّلامُ و بَعَثَ إِلى‏ بِصَدَقَةِ أَبِيهِ مَعَ أَبي إِسْمَاعِيلَ مُصادِفٍ وَذَكَرَ صَدَقات جَعْفَرِ بْنِ مُحَمَّدعَلَيْهِمَا السَّلاَمُ وَصَدَقَة نَفْسَهُ:«بِسْمِ اللَّهِ الرَّحْمنِ الرَّحِيم هذا ما تَصَدَّقَ بِهِ مُوسَى بْنِ جَعْفَر عَلَيْهِ السَّلامُ، تَصَدَّقَ بِأَرْضِهِ مَكانَ كَذا وَكَذا وَحُدُودِ الأَرْضِ كَذا وَكَذا كُلِّها وَنَخْلِها وَأَرْضِها وَبِياضِها وَمائها وَأَرْجائِها وَحُقُوقِها وَشُرْبِها مِنَ الماءِ وَكُلِّ حَقٍّ هُوَلَها فِي مَرْفَعٍ أَوْ مَظْهَر أَوْ غَيْضٍ أَوْ مِرْفَقٍ أَوْ ساحَةٍ أَوْ مَسِيلٍ أَوْ عامِرٍ أَوْ غامِرٍ، تَصَدَّقَ بِجَمِيعِ حَقَّهُ مِنْ ذلِكَ عَلَى وُلْدِهِ مِنْ صُلْبِهِ للرِّجالِ وَالنِّساء يَقْسِمُ، وَإِلَيْها ما اَخْرَجَ اللَّهُ تَعالى‏ مِنْ غَلَّتِها بَعْدَ الَّذِي يَكْفِيها فِي عِمارَتِها و مَرافِقِها وَبَعْدَ ثَلاثِينَ عِذْقاً يُقْسَمُ في مَساكِين أَهْل القَرْيَة بَيْنِ وُلْدِ مُوسَى بْنِ جَعْفَرٍ، لِلذَّكَرِ مِثْلُ حَظِّ الاُنْثَيَيْنِ فَإِنْ تَزَوَّجَتِ اِمْرَأَةٌ مِنْ وُلْدِ مُوسَى بْنِ جَعْفَرٍ فَلا حَقَّ لَها فِي هذِهِ الصَّدَقَةِ حَتّى‏ تَرْجِعَ إِلَيْها بِغَيْرِ زَوْجٍ، فَإِنَّ رَجَعْتَ كانَ لَها مِثْلُ حَظِّ الَّتِي لَمْ تَتَزَوَّجْ قَطُّ مِنْ بَناتِ مُوسَى، وَمَنْ تُوُفِّيَ مِنْ وُلْدِ مُوسَى وَلَهُ وُلْدٌ فَوُلْدُهُ عَلَى سَهْمِ أَبِيهِمْ، لِلذَّكَرِ مِثْلٌ حَظِّ الاُنْثَيَيْنِ، عَلَى مِثْلَ ما شَرَطَ مُوسَى بَيْنَ وُلْدِهِ مِنْ صُلْبِهِ، وَمَنْ تُوُفِّيَ مِنْ وُلْدِ مُوسَى وَلَمْ يَتْرَك وَلَداً رُدَّ حَقَّهُ عَلَى أَهْلِ الصَّدَقَةِ، وَلَيْسَ لِوُلْدِ بَناتِي فِي صَدَقَتِي هذِهِ حَقٌّ إلاّ أَنْ يَكُونَ آباؤُهُمْ مِنْ وُلْدِي وَلَيْسَ لأَحَدٍ فِي صَدَقَتِي حَقٌّ مَعَ وُلْدِي وَوُلْدِ وُلْدِي وَأَعْقابِهم ما بَقِيَ مِنْهُمْ أَحَدٌ. فَإِنِ انْقَرَضُوا وَلَمْ يَبْقَ مِنْهُمْ أَحَدٌ فَصَدَقَتِي عَلَى وُلْدِ أَبي مِنْ اُمِّي ما بَقِيَ مِنْهُمْ أَحَدٌ عَلَى ما شَرَطْتُ بَيْنِ وُلْدِي وَعَقِبي، فَإِن انْقَرَضَ وُلْدُ أَبي مِنْ اُمِّي فَصَدَقَتِي عَلَى وُلْدِ أَبي وَأَعْقابِهم ما بَقِيَ مِنْهُمْ أَحَدٌ.فَإِنْ لَمْ يَبْقَ مِنْهُمْ أَحَدٌ فَصَدَقَتِي عَلَى الأَوْلى‏ فَالأَوْلى‏ حَتّى‏ يَرِثَ اللَّهُ تَعالى‏ الَّذِي وَرِثَها وَهُوَ خَيْرُ الوارِثِينَ تَصَدَّقَ مُوسَى بْنِ جَعْفَرٍ بِصَدَقَةِ هذِهِ وَهُوَ صَحِيحٌ صَدَقَة حَبِيساً بَتّاً بَتْلاًلا مَثْنَويَّةَ فِيها وَلا رَدّاً أَبَداً اِبْتِغاءَ وَجْهَ اللَّهِ تَعالى‏ وَالدّارِ الآخِرَةِ لا يَحِلُّ لِمُؤْمِنٍ يُؤْمِنُ بِاللَّه وَالْيَوْمِ الآخِر أَن يَبِيعَها أَوْ يَبْتاعَها أَوْ يَهَبَها أَوْ يَنْحَلَها أَوْ يُغَيِّرَ شَيْئاً مّما وَضَعْتُها عَلَيْهِ حَتّى‏ يَرِثَ اللَّهُ الأَرْضَ وَمَنْ عَلَيْها، وَجَعَلَ صَدَقَةُ هذِهِ إِلى عَلِيِّ وَإِبْراهيمَ، فَإِنِ انْقَرَضَ أَحَدُهُما دَخَلَ القاسِمُ مَعَ الباقِي مَكانَهُ، فَإِنِ انْقَرَضَ أَحَدُهُما دَخَلَ إِسْمَاعِيلُ مَعَ الباقِي مِنْهُما مَكانَهُ، فَإِنِ انْقَرَضَ أَحَدُهُما دَخَلَ العَبَّاسُ مَعَ الباقِي مِنْهُما، فَإِنِ انْقَرَضَ أَحَدُهُما فَالأَكْبَرُ مِنْ وُلْدِي يَقُومُ مَقامَهُ، فَإِنْ لَمْ يَبْقَ من وُلْدِي إِلاّ واحِدٌ فَهُوَالَّذِي يَقُومُ بِهِ، قالَ: وَقالَ أَبُو الحَسَن‏ عَلَيْهِ السَّلامُ: إِنَّ أَباهُ قَدَّمَ إِسْمَاعِيلَ فِي صَدَقَتِهِ عَلَى العَبَّاسِ وَهُوَ أَصْغَرُ مِنْهُ.',
      expectedEnglishStatus: 'segmented',
      expectedEnglishBodyPrefix: 'Abul Hassan (s) sent me ',
      expectedArabicStatus: 'unsegmented',
    },
    {
      bookId: 'Uyun-akhbar-al-Rida-Volume-1-Saduq',
      id: 80,
      url: 'https://www.thaqalayn-api.net/api/Uyun-akhbar-al-Rida-Volume-1-Saduq/80',
      category: 'Content',
      chapter:
        '7. On Traditions About Musa Ibn Ja’far (s), Harun Ar-rashid and Musa Ibn Al-mahdi',
      englishText:
        '7-1 Muhammad ibn Ibrahim ibn Ishaq al-Taliqani - may God be pleased with him - narrated that Muhammad ibn Yahya al-Sowly quoted on the authority of Abul Abbas Ahmad ibn Abdullah, on the authority of Ali ibn Muhammad ibn Soleiman al-Nowfali, on the authority of Salih ibn Ali ibn Atay’yat that, “The reason for taking Musa ibn Ja’far (s) to Baghdad was that Harun had decided to entrust the affairs (of the government) to his son Muhammad ibn Zubaydeh. He was one of his fourteen sons. He chose three of them. He chose Muhammad ibn Zubaydah to be his successor to the throne, Abdullah Al-Ma’mun to be his successor, and Al-Qasim al-Mo’taman to be the one to follow them. Harun decided to announce this so that everyone - the general public and the elites - knew about it. Then in the year 179 A.H. (794 A.D.) he set out for a Hajj pilgrimage. He issued an order to all towns and ordered that the jurisprudents, the scholars, the Quran recitors, and the military commanders all be present there during the time of the Hajj pilgrimage. He himself set out for Medina.Ali ibn Muhammad al-Nowafali added, “My father narrated for me that the reason why Yahya ibn Khalid’s (Harun’s vizier) vilification of Musa ibn Ja’far in the presence of Ar-Rashid was that Harun had entrusted his son Muhammad ibn Zubaydah to Ja’far ibn Muhammad al-Ash’ath to be educated. Yahya did not like this and told himself that when (Harun) Ar-Rashid dies Muhammad (Al-Amin) will become the ruler, and this will be the end of the period of his power and that of his children. He thought that Muhammad would turn the affairs over to Ja’far ibn Muhammad al-Ash’ath and his children.Yahya knew that Ja’far was a Shiite. Therefore, he acted as if he was of the same sect. Then Ja’far became happy and told him about all of his affairs, and what he thought about Musa ibn Ja’far (s). Once Yahya became informed of his beliefs, he talked about him with (Harun) Ar-Rashid.However, (Harun) Ar-Rashid supported Ja’far and took into consideration his position in the government. Thus he did not make any rush decisions about him. But Yahya kept on talking bad about him with (Harun) Ar-Rashid. One day Ja’far went to see (Harun) Ar-Rashid. Harun honored him, and they talked about his nobility and that of his father. On that day Ar-Rashid ordered that Ja’far be paid twenty-thousand Dinars. Therefore, Yahya hesitated and did not tell Ar-Rashid anything until the night.Then he told Ar-Rashid, “O Commander of the Faithful (Ar-Rashid)! I had told you some things about Ja’far and his religion before. However, you defended him and did not accept what I said. Now there has come up an issue which will make things clear.” Harun said, “What is it?” Yahya said, “Ja’far sends one-fifth of whatever property he gets to Musa ibn Ja’far. I have no doubt that he has done the same with the twenty-thousand Dinars which you ordered to be paid to him.”Then Harun said, “Yes. This could finish things off.” Then he sent for Ja’far at night. Ja’far had become informed of Yahya’s vilification behind his back, did not inform him of everything he did, and their friendship had turned into enmity.When Ar-Rashid’s messenger went to Ja’far at night, Ja’far thought that Harun might have believed what Yahya had said about him and feared that Harun had called him in to kill him. Thus he poured some water over himself, asked for some musk and camphor, rubbed them on his body and wore a shroud over his garment. Then he went to Ar-Rashid. When Harun saw him that way and smelled the camphor and saw the shroud on him, he said, “O Ja’far! What is this?” He replied, “O Commander of the Faithful! I know that they have told you bad things about me behind my back. When you sent me someone at this hour, I was not secure thinking that their backbiting had affected you and you have called me in on the mat to kill me.Harun said, “Never! However, I have been informed that you send one-fifth of whatever you get to Musa ibn Ja’far, and that you have done the same with the twenty-thousand Dinars. I want this to be clarified for me.” Then Ja’far said, “O Commander of the Faithful! God is the Greatest! Please order one of your servants to come with me and bring the money back to you sealed as it was.” Then Ar-Rashid told hisservant, “Take Ja’far’s ring (to show his family and get them to trust you), go to his house and bring me the money.” Ja’far told him the name of his slave-wife who had the money. Then she gave the servant the sealed bags of money, and he brought them to (Harun) Ar-Rashid. Then Ja’far told Harun, “This is the first case for you to see that they ascribe false things to me.” Harun said, “O Ja’far! You are right. Return home. You are secure. I will not accept anyone’s words about you.”The narrator of this tradition added, “However, Yahya did not stop in his attempts to undermine Ja’far.”Al-Nowafali added, “Ali ibn Al-Hassan ibn Ali ibn Umar ibn Ali narrated on behalf of some of the Sheikhs that once when Harun was performing a Hajj pilgrimage before this one, Ali ibn Isma’il ibn Ja’far ibn Muhammad met me and said, How come you have withdrawn yourself so much? Why don’t you pay any attention to the affairs of the Vizier?”Then the vizier sent someone after me, and I accompanied him. I presented my needs to him. The reason behind this was that Yahya ibn Khalid had asked Yahya ibn Abi Maryam, “Can you introduce one of the members of the household of Abi Talib who has worldly inclinations which I can fulfill?” He had answered, “Yes. I know someone with these traits. He is Ali ibn Isma’il ibn Ja’far.” Yahya sent someone after him and told him, “Inform me about the affairs of your uncle (Imam Kadhim), his followers, and the property that they bring for him.”Ali ibn Isma’il said, “Yes. I know about him.” Then he started to say bad things about the Imam (s). He said, “One instance of his extensive wealth is related to when he had bought a land called ‘Al-Yasirieh  When they brought the money, the seller said, “I do not want these coins. Give me other coins.” Then the Imam (s) ordered that the coins be returned to his treasury, and thirty-thousand Dinars of the same weight and type that the seller wanted be brought for him.Al-Nowfali added, “My father narrated that Musa ibn Ja’far (s) had entrusted some of his affairs to Ali ibn Isma’il. Even some of the letters of the Imam (s) to his followers were written in Ali ibn Isma’il’s handwriting. However, he slowly became distant from the Imam (s). When (Harun) Ar-Rashid decided to return to Iraq, they informed Musa ibn Ja’far (s) that his brother was planning to go to Iraq along with theKing. The Imam (s) called his brother in and asked, “What is wrong with you? Why do you want to go with the King?” He said, “I have debts.: The Imam (s) said, “I will pay them back.” He said, “What about the expenses for my family?” The Imam (s) said, “Fine. I will pay for them.” However, Ali ibn Isma’il did not give up going with the King. The Imam (s) sent him three hundred Dinars and four thousand Dirhams by means of his brother Muhammad (ibn Isma’il) and said, “So use these for your travel expenses but do not make my children orphans.”',
      arabicText:
        '1 - حَدَّثَنا مُحَمَّدُ بْنُ إِبْراهيمَ بْنِ إِسْحاقَ الطَّالِقانِيُ‏ رَضِىَ اللهُ عَنْهُ قالَ: حَدَّثَنا مُحَمَّدُ بْنُ يَحْيَى الصُّوليُّ قالَ: حَدَّثَنا أَبُو العَبَّاسِ أَحْمَدُ بْنُ عَبْدِ اللَّهِ، عَنْ عَلِىِّ بْنِ مُحَمَّدِ بْنِ سُلَيْمان النُّوفَلِيِّ، عَنْ صالِحِ بْنِ عَلِىِّ بْنِ عَطِيَّةِ قالَ: كانَ السَّبَبُ فِي وُقُوعِ مُوسَى بْنِ جَعْفَرٍعَلَيْهِمَا السَّلاَمُ إِلى بَغدْادَ: أَنَّ هارُونَ الرَّشِيدَ أَرادَ أَنْ يَعْقِدَ الأَمْرَ لِإِبْنِهِ مُحَمَّدِ بْنِ زُبَيْدَةَ، وَكانَ لَهُ مِنَ الْبَنِينَ أَرْبَعَةَ عَشَر ابْناً، فَاخْتارَ مِنْهُمْ ثَلاثَةً: مُحَمَّدِ بْنِ زُبَيْدَةَ، وَجَعَلَهُ وَلِيِّ عَهْدِهِ وَعَبْدِ اللَّهَ الْمَأمُونَ، وَجَعَلَ الأَمْرَ بَعْد ابْنِ زُبَيْدَةَ، وَالقاسِمِ المُؤْتَمَنَ، وَجَعَلَ لَهُ الأَمْرَ من بَعْدَ الْمَأمُونِ، فَأَرادَ أَنْ يُحْكِمَ الأَمْرَ فِي ذلِكَ، وَيَشْهَرُهُ شُهْرَةً يَقِفُ عَلَيْها الخاصُّ وَالعامُّ، فَحَجَّ فِي سَنَةِ تِسْعٍ وَسَبْعِينَ وَمائَةٍ وَكَتَبَ إِلى جَمِيعَ الآفاقِ وَيَأْمُرُ الفُقَهاءَ وَالعُلَماءَ وَالقُرَّاءَ وَالاُمَراء أَنْ يَحْضَرُوا مَكَّةَ أيَّامَ المَوْسِمِ، فَأَخذَ هُوَطَرِيقَ المَدِينَةِ، قالَ: عَلِىُّ بْنُ مُحَمَّدٍ النُّوفَلِيُّ: فَحَدِّثْنِي أَبي أَنَّهُ كانَ سَبَبُ سِعايَةِ يَحْيَى بْنِ خالِدٍ بِمُوسَى بْنِ جَعْفَرٍ عَلَيْهِ السَّلامُ وَضْعَ الرَّشِيدِ اِبْنَهُ مُحَمَّدَ بْنَ زُبَيْدَةَ فِي حِجْرِ جَعْفَرِ بْنِ مُحَمَّدِ بْنِ الأَشْعَثِ فَساءَ ذلِكَ يَحْيَى وَقالَ: إِذا ماتَ الرَّشِيدُ، وَأَفْضَى الأَمْرُ إِلى مُحَمَّدٍ انْقَضَتْ دَوْلَتِي وَدَوْلَة وُلْدِي، وَتَحَوَّلَ الأَمْرُ إِلى جَعْفَرِ بْـنِ مُحَمَّدِ بْنِ الأَشْعَثِ وَوُلْدِهِ، وَكـانَ قَدْ عَرَفَ مَذْهَبَ جَعْفَرٍ فِي التَّشَيُّع،فَأَظْهَرَ لَهُ أَنَّهُ عَلَى مَذْهَبِهِ فَسُرَّ بِهِ جَعْفَرٌ وَأَفْضى‏ إِلَيْهِ بِجَمِيعِ اُمُورِهِ وَذَكَرَ لَهُ ما هُوَعَلَيْهِ فِي مُوسَى بْنِ جَعْفَرٍعَلَيْهِمَا السَّلاَمُ فَلَمَّا وَقَفَ عَلَى مَذْهَبِهِ سَعى‏ بِهِ إِلى الرَّشِيدِ، وَكانَ الرَّشِيدُ يَرْعى‏ لَهُ مَوْضِعَهُ مَوْضِعَ أَبِيهِ مِنْ نُصْرَةِ الخَلافَة، فَكانَ يُقَدِّمُ فِي أَمْرِهِ وَيُؤَخِّرُ، وَيَحْيَى لا يَأْلُو أَن يَحْطِبَ عَلَيْهِ إلَى أَنْ دَخَلَ يَوْماً إِلى الرَّشِيدِ، فَأَظْهَرَ لَهُ إِكْراماً وَجَرى‏ بَيْنَهُما كَلامَ مَزِيَّةِ جَعْفَرٍ لِحُرْمَتِهِ وَحُرْمَة أَبِيهِ، فَأَمَرَ لَهُ الرَّشِيدُ فِي‏ذلِكَ اليَوْمَ بِعِشْرِينَ أَلْفَ دِينارٍ، فَأَمْسَكَ يَحْيَى عَنْ أَنْ يَقُولُ فِيهِ شَيْئاً حَتّى‏ أَمْسى‏، ثُمَّ قالَ لِلرَّشِيدِ: يا أَمِيرَ الْمُؤْمِنينَ قَدْ كُنْتُ أَخْبَرْتُكَ عَنْ جَعْفَرٍ وَمَذْهَبِهِ، فَتُكَذِّبُ عَنْهُ وَههُنا أَمْرٌ فِيهِ الفَيْصَلُ، قالَ: وَما هُوَ؟ قالَ: إِنَّهُ لا يَصِلُ إِلَيْهِ مالٌ مِنْ جَهَة مِنَ الجَهاتِ إِلاّ اَخْرَجَ خَمْسَهُ فَوَجَّهَ بِهِ إِلى مُوسَى بْنِ جَعْفَرٍ عَلَيْهِ السَّلامُ، وَلَسْتُ أَشُكُّ أَنَّهُ قَدْ فَعَلَ ذلِكَ فِي العِشْرِينَ الأَلْفَ دِينارٍ الَّتِي أَمَرْتَ بِها لَهُ، فَقالَ هارُونُ: إِنَّ فِي هذا لَفَيَْلاً، فَأَرْسَلَ إِلى جَعْفَرٍ لَيْلاً، وَقَدْ كانَ عَرَفَ سِعايَةَ يَحْيَى بِهِ فَتَبايَنا وَأَظْهَرَ كُلُّ واحِدٍ مِنْهُما لِصاحِبِهِ العَداوَة، فَلَمَّا طَرَقَ جَعْفَراً رَسُولُ الرَّشِيدِ بِاللَّيلِ خَشِيَ أَنْ يَكُونَ قَدْ سَمِعَ فِيهِ قَوْلَ يَحْيَى وَأَنَّهُ إِنَّما دَعاهُ لِيَقْتُلَهُ، فَأَفاضَ عَلَيْهِ ماءً، وَدَعا بِمِسْكٍ وَكافُورٍ فَتَحَنَّطَ بِهِما وَلَبِسَ بُرْدَةً فَوْقَ ثِيابِهِ، وَأَقْبَلَ إِلى الرَّشِيدِ.فَلَمَّا وَقَعَتْ عَلَيْهِ عَيْنَهُ وَشَمَّ رائِحَةَ الكافُور وَرَأَى الْبُرْدَةَ عَلَيْهِ، قالَ: يا جَعْفَرُ ما هذا؟ فَقالَ: يا أَمِيرَ الْمُؤْمِنِينَ: قَدْ عَلِمْتُ أَنَّهُ سُعِيَ بي عِنْدَكَ، فَلَمَّاجاءَنِي رَسُولِكَ جاءَنِي رَسُولُكَ فِي هذِهِ السَّاعَةِ لَمْ آمَنْ أَنْ يَكُونَ قَدْ قَدَحَ فِي قَلْبِكَ ما يُقالُ عَلِيِّ، فَأَرْسَلْتَ إِلَىَّ لِتَقْتُلَنِي، قالَ: كَلا، وَلكِن قَدْ خُبِّرْتُ إِنَّكَ تَبْعَثُ إِلى مُوسَى بْنِ جَعْفَرٍ مِنْ كُلِّ ما يَصيرُ إِلَيكَ بِخُمْسِهِ وَإِنَّكَ قَدْ فَعَلْتَ بِذلِكَ فِي الْعِشْرِينَ الأَلْفَ دِينارٍ، فَأَحْبَبْتُ أَنْ أَعْلَمَ ذلِكَ، فَقالَ جَعْفَرٌ: اللَّهُ أَكْبَرُ يا أَمِيرَ الْمُؤْمِنينَ تَأْمُرُ بَعْضَ خَدِمَكَ يَذْهَبُ فَيَأْتِيكَ بِها بِخَواتِيمِها، فَقالَ الرَّشِيدُ لِخادِمٍلَهُ: خُذْ خاتَمَ جَعْفَرٍ وَانْطَلِقْ بِهِ حَتَّى تَأْتِيَني بِهذَا المالِ وَسَمّى‏ لَهُ جَعْفَرٌ جارِيَتَهُ الَّتِي عِنْدَها المالُ، فَدَفَعَتْ إِلَيْهِ البِدَرَ بِخَواتِيمِها، فَأَتى‏ بِها الرَّشِيدَ، فَقالَ لَهُ جَعْفَرٌ: هذا أَوَّل ما تَعْرِفُ بِهِ كِذْبَ مَنْ سَعى‏ بي إِلَيكَ، قالَ: صَدَقْتَ يا جَعْفَرُ، انْصَرِفْ آمِناً، فَإِنِّي لا أَقْبَلُ فيكَ قَوْلَ أَحَدٍ، قالَ: وَجَعَلَ يَحْيَى يَحْتالُ فِي إِسْقاطِ جَعْفَرٍ.قالَ النُّوفَلِيِّ: فَحَدِّثْنِي عَلِىُّ بْنُ الحَسَنِ بْنِ عَلِىِّ بْنِ عُمَرَ بْنِ عَلِىِّ، عَنْ بَعْضِ مَشايِخِهِ - وَذلِكَ فِي حُجَّةِ الرَّشِيدِ قَبْلَ هذِهِ الحُجَّةِ - قالَ: لَقِيَني عَلِىُّ بْنُ إسْماعِيلَ بْنِ جَعْفَرِ بْنِ مُحَمَّدٍ، لي: ما لَكَ قَدْ أَخْمَلْتَ نَفْسِكَ؟! ما لَكَ لا تُدَبِّرُ اُمُور الوَزِيرِ؟ فَقَدْ أَرْسَلَ إِلى‏ فَعادَلْتُهُ وَطَلَبْتُ الْحَوائِجَ إِلَيْهِ.وَكانَ سَبَب ذلكَ أَنَّ يَحْيَى بْنِ خالِدٍ قالَ لِيَحْيَى بْنِ أَبي مَرْيَمَ: ألا تَدُلُّنِي عَلَى رَجُلٍ مِنْ آلِ أَبي طالِبٍ لَهُ رَغْبَةٌ فِي الدُّنْيا فَأُوَسِّعَ لَهُ مِنْها؟! قالَ: بَلى‏، أَدُلَّكَ عَلَى رَجُلٍ بِهذِهِ الصِّفَة وَهُوَ عَلِىُّ بْنُ إِسْماعِيل بْنِ جَعْفَرٍ، فَأَرْسَلَ إِلَيْهِ يَحْيَى فَقالَ: أَخْبَرنِي عَنْ عَمِّكَ وَعَنْ شِيعَتِهِ وَالْمالِ الَّذِي يُحْمَلُ إِلَيْهِ، فَقالَ لَهُ: عِنْدِي الخَبَرُ وَسَعى‏ بِعَمِّهِ فَكانَ مِنْ سِعايَتِهِ أَنْ قالَ: مِنْ كِثْرَةِ الْمالِ عِنْدَهُ أَنَّهُ اشْتَرى‏ ضَيْعَةً تُسَمّى‏ اليَسِيرَةِ بِثَلاثِينَ أَلْفَ دِينارٍ، فَلَمَّا أَحْضَرَ المالَ، قالَ البائِعُ: لا اُرِيدُ هذاالنَّقْدَ، اُرِيدُ نَقداً كَذا وَكَذا، فَأَمَرَ بِها فَصُبَّتْ فِي بَيْتِ مالِهِ وَاَخْرَجَ مِنْهُ ثَلاثِينَ أَلْفَ دِينارٍ مِنْ ذلِكَ النَّقْدَ وَوَزْنَه فِي ثَمَن الضَّيْعَةِ.قالَ النُّوفَلِيِّ: قالَ أَبي: وَكانَ جَعْفَرٍعَلَيْهِمَا السَّلاَمُ يَأْمُر لِعَلِيِّ بْنِ إِسْمَاعِيل وَيَثِقُ بِهِ حَتّى‏ رُبَما خَرَجَ الْكِتابُ مِنْهُ إِلى بَعْضِ شِيعَتِهِ بِخَطِّ عَلِىِّ بْنِ إِسْماعِيلَ: ثُمَّ اسْتَوْحَشَ مِنْهُ، فَلَمَّا أَرادَ الرَّشِيدُ الرَّحْلَةَ إِلى العِراق بَلَغَ مُوسَى بْنِ جَعْفَرٍ: أَنَّ عَلِيّاً ابْنِ أَخِيهِ يُرِيدُ الخُرُوجَ مَعَ السُّلْطانِ إِلى العِراق، فَأَرْسَلَ إِلَيْهِ: ما لَكَ لِخُرُوجِ مَعَ السُّلْطانِ؟! قالَ: لأَنَّ عَلِيِّ دَيْناً، فَقالَ:دَيْنُكَ عَلِيِّ، قالَ: فَتَدْبِيرُ عِيالي؟! قالَ: أَنَا أَكْفِيهِمْ، فَأبى‏ إِلاّ الْخُرُوجَ، فَأَرْسَلَ إِلَيْهِ مَعَ أَخِيهِ مُحَمَّدِ [بْنِ إِسْمَاعِيلَ] بْنِ جَعْفَرٍ بِثَلاثِمائةٍ دِينارٍ و أَرْبَعَةَ آلافَ دِرْهَمٍ فَقالَ لَهُ: اجْعَلْ هذا فِي جَهازِكَ وَلا تُؤْتِمْ وُلْدِي.',
      expectedEnglishStatus: 'segmented',
      expectedEnglishBodyPrefix: 'The reason for taking Mu',
      expectedArabicStatus: 'segmented',
      expectedArabicBodyPrefix: 'عَلِىُّ بْنُ مُحَمَّدٍ ا',
    },
    {
      bookId: 'Uyun-akhbar-al-Rida-Volume-1-Saduq',
      id: 120,
      url: 'https://www.thaqalayn-api.net/api/Uyun-akhbar-al-Rida-Volume-1-Saduq/120',
      category: 'Content',
      chapter: '11. On Traditions From al-Ridha About Unity',
      englishText:
        '11-12 Ahmad ibn Ziyad ibn Ja’far al-Hamadani - may God be pleased with him - narrated that Ali ibn Ibrahim ibn Hashem quoted on the authority of his father, on the authority of Ali ibn Ma’bad, on the authority of Al-Hussein ibn Khalid that he told Al-Ridha (s), “O son of the Prophet of God! The people narrate that the Messenger of God (s) said, ‘God created Adam in His image.’ The Imam (s) said, ‘May God kill them! They have omitted the beginning part of the tradition. The Messenger of God (s) passed by two men who were verbally abusing each other. The Prophet (s) heard one of them say to his companion, ‘May God disfigure your face and of everyone who looks like you!’ The Prophet of God (s) said, ‘O Abdullah! Do not say this to your brother since indeed the Honorable the Exalted God created Adam in His image.’”',
      arabicText:
        '12 - حَدَّثَنا أَحْمَدُ بْنُ زِيادِ بْنِ جَعْفَرٍ الْهَمَذانيُّ رَضِىَ اللهُ عَنْهُ قالَ: حَدَّثَنا عَلِىُّ بْنُ إِبراهِيمِ بْنِ هاشِمٍ، عَنْ أَبِيهِ، عَن عَلِىُّ بْنُ مَعبَدٍ، عَنِ الحُسَيْنِ بْنِ خالِدٍ قالَ: قُلْتُ لِلرِّضا عَلَيْهِ السَّلامُ: يا ابْنَ رَسُولِ اللَّهِ إِنّ‏ن النَّاسَ يَروُونَ: أَنَّ رَسُولَ اللَّهِ‏ صَلَّى اللهُ عَلَيْهِ وَآلِهِ قالَ: إِنَّ اللَّهَ عَزَّ وَجَلَّ خَلَقَ آدَمَ عَلَى صُورَتِهِ؟ فَقالَ: قاتَلَهُمُ اللَّهُ حَذَفُوا أَوَّلَ الحَدِيثِ: إنَّ رَسُولِ اللَّهِ‏ صَلَّى اللهُ عَلَيْهِ وَآلِهِ مَرَّ بِرَجُلَينِ يَتَسابانِ، فَسَمَعَ أَحَدَهُما لِصاحِبِهِ: قَبَّحَ اللَّهُ وَجهَكَ وَوَجْهَ مَن يُشبِهُكَ، فَقالَ‏ صَلَّى اللهُ عَلَيْهِ وَآلِهِ: لَهُ يا عَبْدِ اللَّه لا تَقُل هذا لأَخِيكَ، فَإِنَّ اللَّهَ عَزَّ وَجَلَّ خَلَقَ آدَمَ عَلَى صُورَتِهِ.',
      expectedEnglishStatus: 'segmented',
      expectedEnglishBodyPrefix: 'O son of the Prophet of ',
      expectedArabicStatus: 'segmented',
      expectedArabicBodyPrefix: 'قُلْتُ لِلرِّضا عَلَيْهِ',
    },
    {
      bookId: 'Uyun-akhbar-al-Rida-Volume-1-Saduq',
      id: 200,
      url: 'https://www.thaqalayn-api.net/api/Uyun-akhbar-al-Rida-Volume-1-Saduq/200',
      category: 'Content',
      chapter: '26. On Rare Traditions From al-Ridha About Various Issues',
      englishText:
        '26-18 (The author of the book narrated) my father - may God be pleased with him - narrated that Sa’d ibn Abdullah quoted on the authority of Ahmad ibn Muhammad ibn Isa, on the authority of Al-Hassan ibn Ali ibn Fadhdhal, on the authority of Abil Hassan (s), “The moon did not shine for the Children of Israel for some time. The Honorable the Exalted God revealed the following to Moses (s), ‘Take the remaining bones of Joseph (s) out of Egypt.’ God promised that once the bones were taken out, the moon would shine again.’ Moses (s) sought for someone who knew where they were. He was told that an old lady knew where they were. Moses (s) sent for her. They brought a crippled blind old woman. Moses (s) asked her, ‘Do you know where Joseph (s) is buried?’ She said, ‘Yes.’ Moses (s) said, ‘Then let me know where it is.’ She said, ‘I have four conditions for this. First, you must heal my legs; second you must return my youth to me; third you must return my sight; fourth you must take me to Paradise along with you.’ Moses (s) thought that these conditions were too much to be asked for, but the Honorable the Exalted God revealed to him, ‘O Moses! Give her what she asks for as you are doing that on My behalf.’ Moses (s) did that and the lady showed him the grave. Moses (s) brought the bones out of a marble coffin from the Nile’s shore. Then the moon rose. They took the bones to Syria. From then on the People of the Book take their dead ones to Syria.”',
      arabicText:
        '18 - حَدَّثَنا أَبي رَضِىَ اللهُ عَنْهُ قالَ: حَدَّثَنا سَعْدِ بْنِ عَبْدِ اللَّه، عَن أَحْمَدِ بْنِ مُحَمَّدِ بْنِ عِيسَى عَنِ الحَسَن بن عَلِىِّ بْنِ فضال، عَن أَبي الحَسَن‏ عَلَيْهِ السَّلامُ أَنَّهُ قالَ احتبس القَمَر، عَن بَنِي إِسْرائِيل فَأَوحى اللَّه عَزَّ وَجَلَّ إِلى مُوسَى أَن اُخْرِجَ عظام يُوسِف‏ عَلَيْهِ السَّلامُ من مصر وَوعده طُلُوع القَمَر إِذا اُخْرِجَ عظامه فسأل مُوسَى‏ عَلَيْهِ السَّلامُ، عَن من يَعْلَمُ مَوْضِعَهُ فَقِيلَ لَهُ إِن ههُنا عجوز تعلم علمه فَبَعَثَ إِلَيْهِ افَأَتي بعجوز مقعدة عَمْياء فَقالَ لَها تعرفين مَوْضِع‏قَبْرِ يُوسِف قالَتْ نعم قالَ فَأَخبريني بِهِ فَقالَتْ لا حَتّى‏ تعطيني أَرْبَعَ خصال تطلق لي‏ رجلي وَتعيد إِلى‏ شِبابِي وَتَرُدَّ إِلى‏ بصري وتجعلني مَعَكَ فِي الجَنَّة قالَ فكبر ذلِكَ عَلَى مُوسَى‏ عَلَيْهِ السَّلامُ قالَ فَأَوحى اللَّه عَزَّ وَجَلَّ إِلَيْهِ يا مُوسَى أعطها ما سَأَلْت فَإِنَّكَ إِنَّما تُعْطي عَلِيِّ فَفَعَلَ فدلته عَلَيْهِ فاستخرجه من شاطئ النيل فِي صندوق مرمر فَلَمَّا َخرجه طلع القَمَر فحمله إِلى الشام فَلِذلِكَ يحمل أَهْل الْكِتاب موتاهم إِلى الشام.',
      expectedEnglishStatus: 'segmented',
      expectedEnglishBodyPrefix: 'The moon did not shine f',
      expectedArabicStatus: 'segmented',
      expectedArabicBodyPrefix: 'احتبس القَمَر، عَن بَنِي',
    },
    {
      bookId: 'Al-Tawhid-Saduq',
      id: 2,
      url: 'https://www.thaqalayn-api.net/api/Al-Tawhid-Saduq/2',
      category: 'Content',
      chapter: '1. Reward for the Monotheists and Gnostics',
      englishText:
        '1. Abu Ja’far Muhammad ibn `Ali ibn Musa ibn Bawayh al-Qummi, (may Allah be pleased with him) said: `Ali ibn al-Husayn, my father (may Allah be pleased with him) said, that Sa’d ibn `Abd Allah on the authority of Ahmad ibn Abu `Abd Allah al-Barqi said: Abu `Imran al-`Ijli said: Muhammad ibn Sinan said: Abu al-`Ala al-Khaffaf said: `Atiyyah al`Awfi on the authority of Abu Sa’id al-Khudri, that The Messenger of Allah (SA) said: “Neither I nor anyone before me has said anything like: `There is no god but Allah’ [La ilaha illa Allah].”',
      arabicText:
        '1 - قال أبو جعفر محمد بن علي بن الحسين بن موسى بن بابويه القمي رضي الله عنه: حدثنا أبي - رضي الله عنه - قال: حدثنا سعد بن عبد الله، عن أحمد ابن أبي عبد الله البرقي، قال: حدثني أبو عمران العجلي، قال: حدثنا محمد بن سنان قال: حدثنا أبو العلاء الخفاف، قال: حدثنا عطية العوفي، عن أبي سعيد الخدري، قال: قال رسول الله صلى الله عليه وآله وسلم: ما قلت ولا قال القائلون قبلي مثل لا إله إلا الله. ',
      expectedEnglishStatus: 'segmented',
      expectedEnglishBodyPrefix: 'Neither I nor anyone bef',
      expectedArabicStatus: 'segmented',
      expectedArabicBodyPrefix: 'قال رسول الله صلى الله ع',
    },
    {
      bookId: 'Al-Tawhid-Saduq',
      id: 4,
      url: 'https://www.thaqalayn-api.net/api/Al-Tawhid-Saduq/4',
      category: 'Content',
      chapter: '1. Reward for the Monotheists and Gnostics',
      englishText:
        '3. Muhammad ibn al-Hasan ibn Ahmad ibn al-Walid (may Allah be pleased with him) said: Sa’d ibn `Abd Allah, on the authority of Ahmad ibn Hilal on the authority of al-Hasan ibn `Ali ibn Fuddal, on the authority of Abu Hamzah that Imam Baqir (AS) said: “There is nothing greater in reward than testifying that: There is no god but Allah [La ilaha illa Allah], because nothing equals Allah, the Mighty and High, and nobody shares His Power.”',
      arabicText:
        '3 - حدثنا محمد بن الحسن بن أحمد بن الوليد رحمه الله، قال: حدثنا سعد بن عبد الله، عن أحمد بن هلال، عن الحسن بن علي بن فضال، عن أبي حمزة، عن أبي جعفر عليه السلام، قال: سمعته يقول: ما من شئ أعظم ثوابا من شهادة أن لا إله إلا الله لأن الله عز وجل لا يعدله شئ ولا يشركه في الأمر أحد . ',
      expectedEnglishStatus: 'segmented',
      expectedEnglishBodyPrefix: 'There is nothing greater',
      expectedArabicStatus: 'segmented',
      expectedArabicBodyPrefix: 'سمعته يقول: ما من شئ أعظ',
    },
    {
      bookId: 'Al-Tawhid-Saduq',
      id: 20,
      url: 'https://www.thaqalayn-api.net/api/Al-Tawhid-Saduq/20',
      category: 'Content',
      chapter: '1. Reward for the Monotheists and Gnostics',
      englishText:
        '19. And as the above chain of narrators that The Messenger of Allah (SA) said: “Be it day or night, anyone who professes that `There is no god but Allah’ will have all his evil deeds erased from his book (of reckoning).”',
      arabicText:
        '19 - وبهذا الإسناد قال: قال رسول الله صلى الله عليه وآله وسلم: من قال: لا إله إلا الله في ساعة من ليل أو نهار طلست  ما في صحيفته من السيئات. ',
      expectedEnglishStatus: 'segmented',
      expectedEnglishBodyPrefix: 'Be it day or night, anyo',
      expectedArabicStatus: 'segmented',
      expectedArabicBodyPrefix: 'قال رسول الله صلى الله ع',
    },
    {
      bookId: 'Al-Tawhid-Saduq',
      id: 50,
      url: 'https://www.thaqalayn-api.net/api/Al-Tawhid-Saduq/50',
      category: 'Content',
      chapter: '2. Divine Unity and‬‬ Negation of Anthropomorphism',
      englishText:
        '14. `Ali ibn Ahmad ibn Muhammad ibn `Imran al-Daqqaq (may Allah have mercy on him) said: Muhammad ibn Abu `Abd Allah al-Kufi said: Muhammad ibn Isma`il al-Barmaki said: `Ali ibn al- `Abbas related to me that Ja`far ibn Muhammad al-Ash`ari related to me, on the authority of Fath ibn Yazid al-Jurjani that I wrote to Abu Al-Hasan (`Ali) al-Rida (AS) asking him about Divine Unity. Therefore, he replied to me in his own writing. Ja`far says: Verily, Fath took out the letter for me so I read it myself in Abu al-Hasan’s (AS) writing: In the name of Allah, the Most Compassionate, the Most Merciful. All praise be to Allah, who gave human beings a natural predisposition to recognize their Lord and to praise Him. Allah guides humankind towards Himself through His Creation, and who proves that He is Eternal by bringing creatures into existence. He has made them resemble each other to prove that there is nothing that resembles Him. He has made His Signs as witnesses to His Might. His Essence is independent from His Attributes. Eyes are prevented from seeing Him. Imagination is incapable of encompassing Him. There is no duration for His Being, nor is there any limit for His Continuation. Human senses do not encompass Him. No screen (of non-understandability) can conceive Him. The only screen between the Creator and the created is creation itself. The reason why the created have been screened from the Creator is to prevent the created from conceiving of their Creator in terms which are unworthy. This is because the adjectives which apply to the created are not suitable for the Creator. The other reason (that Allah cannot be understood) is that there is a world of difference between the Creator and the created, the Sustainer and the sustained (the Ruler and the ruled), and the Confiner and the confined. He is One, but not in a numerical sense. He is the Creator, but not in the sense of movement or action. He is the All-Hearing, but not through any auditory organ. And He is the All-Seeing, but not by visual means. He is a Witness, but without mutual contact. He is Manifest, but not in the sense of being distant. He is Hidden, but not in the sense of being behind a curtain. He is Apparent, but not in the sense of being in front of anything. Penetrating eyes have called miserable trying to perceive the truth about Him. His Existence dwarfs and cripples the imagination (in its attempt to grasp Him). The first step in accepting faith is acknowledging the existence of Allah. And the most perfect way of acknowledging Him lies in recognizing His Unity. And the peak of His Unity lies in negating that His Attributes are part of His Essence, since attributes are separate from the entity they describe in the same way that the entity is independent of and separate from the attributes which describe it. If united, the entity and its attributes produce plurality (as opposed to unity). Plurality nullifies eternity. Hence, whoever ascribes attributes to Allah has actually measure Him. And whoever measures Him has actually nullified His Eternity. Whoever asks how He is, seeks to describe and explain Him. Whoever asks what He is, actually induces Him. Whoever asks where He is, actually vacates Him (from other places). Whoever asks how long He will exist, actually confines Him (to a limited time). He was the Knower before there was anything to know. He was the Creator when there was no creation. He was the Lord when there was nothing over which to rule. He was the One God when there was nothing to serve. Such is a description of our Lord. And He is far above what the narrators have said about Him.',
      arabicText:
        '14 - حدثنا علي بن أحمد بن محمد بن عمران الدقاق رحمه الله، قال: حدثنا محمد بن أبي عبد الله الكوفي، قال: حدثنا محمد بن إسماعيل البرمكي، قال: حدثني علي بن العباس، قال: حدثني جعفر بن محمد الأشعري، عن فتح بن يزيد الجرجاني، قال: كتبت إلى أبي الحسن الرضا عليه السلام أسأله عن شئ من التوحيد فكتب إلي بخطه - قال جعفر: وإن فتحا أخرج إلى الكتاب فقرأته بخط أبي - الحسن عليه السلام: بسم الله الرحمن الرحيم الحمد لله الملهم عباده الحمد، وفاطرهم على معرفة ربوبيته، الدال على وجوده بخلقه، وبحدوث خلقه على أزله، وبأشباههم على أن لا شبه له، المستشهد آياته على قدرته، الممتنع من الصفات ذاته  ومن الأبصار رؤيته، ومن الأوهام الإحاطة به لا أمد لكونه ولا غاية لبقائه لا يشمله المشاعر و لا يحجبه الحجاب فالحجاب بينه وبين خلقه لامتناعه مما يمكن في ذواتهم ولا مكان ذواتهم مما يمتنع منه ذاته، ولافتراق الصانع والمصنوع والرب والمربوب، والحاد والمحدود، أحد لا بتأويل عدد، الخالق لا بمعنى حركة  السميع لا بأداة، البصير لا بتفريق آلة، الشاهد لا بمماسة، البائن لا ببراح مسافة  الباطن لابا جتنان، الظاهر لا بمحاذ، الذي قد حسرت دون كنهه نواقد الأبصار  وامتنع وجوده جوائل الأوهام  . أول الديانة معرفته، وكمال المعرفة توحيده، وكمال التوحيد نفي الصفات عنه، لشهادة كل صفة أنها غير الموصوف، وشهادة الموصوف أنه غير الصفة، و شهادتهما جميعا على أنفسهما بالبينة الممتنع منها الأزل  فمن وصف الله فقد حده ومن حده فقد عده، ومن عده فقد أبطل أزله، ومن قال: كيف فقد استوصفه، و من قال: على م فقد حمله، ومن قال: أين فقد أخلى منه، ومن قال: إلى م فقد وقته، عالم إذ لا معلوم، وخالق إذ لا مخلوق، ورب إذ لا مربوب، وإله إذ لا مألوه وكذلك يوصف ربنا، وهو فوق ما يصفه الواصفون. ',
      expectedEnglishStatus: 'unsegmented',
      expectedArabicStatus: 'segmented',
      expectedArabicBodyPrefix: 'جعفر: وإن فتحا أخرج إلى ',
    },
    {
      bookId: 'Al-Tawhid-Saduq',
      id: 200,
      url: 'https://www.thaqalayn-api.net/api/Al-Tawhid-Saduq/200',
      category: 'Content',
      chapter:
        '12. The Commentary of verse 88 of Chapter 28 the Narrative [al-Qasas] Everything is perishable but He.',
      englishText:
        '4. And the same chain of narrators that Abu `Abd Allah al-Sadiq (AS) said: “We are the Face [wajh] of Allah, which does not perish.”',
      arabicText:
        '4 - وبهذا الإسناد قال: قال أبو عبد الله عليه السلام: نحن وجه الله الذي لا يهلك . ',
      expectedEnglishStatus: 'segmented',
      expectedEnglishBodyPrefix: 'We are the Face [wajh] o',
      expectedArabicStatus: 'segmented',
      expectedArabicBodyPrefix: 'قال أبو عبد الله عليه ال',
    },
    {
      bookId: 'Al-Tawhid-Saduq',
      id: 500,
      url: 'https://www.thaqalayn-api.net/api/Al-Tawhid-Saduq/500',
      category: 'Content',
      chapter: '62. Allah Only Des What is Best for His Servants',
      englishText:
        '2. Abu Ahmad al-Hasan ibn `Abd Allah ibn Sa`id al-`Askari said: `Abd Allah ibn Muhammad ibn `Abd al-Karim said: Muhammad ibn `Abd al-Rahman al-Barqi said: `Amr ibn Abu Salamah said: I read to Abu `Umar al-San`ani on the authority of al-`Ala’ ibn `Abd al-Rahman, on the authority of his father, on the authority of Abu Hurayrah that The Messenger of Allah (SA) said: There are many beggars with unkempt hair, who are covered in dust, and who wear nothing but two tattered garments, who are turned away when they knock on doors. If they swear by Allah, the Mighty and High, He will keep their oath.',
      arabicText:
        '2 - حدثنا أبو أحمد الحسن بن عبد الله بن سعيد العسكري، قال: حدثنا عبد الله بن محمد بن عبد الكريم، قال: حدثنا محمد بن عبد الرحمن البرقي، قال: حدثنا عمرو بن أبي سلمة، قال: قرأت على أبي عمر الصنعاني  عن العلاء بن عبد الرحمن، عن أبيه، عن أبي هريرة: أن رسول الله صلى الله عليه وآله قال وسلم: رب أشعث أغبر ذي طمرين مدفع بالأبواب  لو أقسم على الله عز وجل لأبره. ',
      expectedEnglishStatus: 'unsegmented',
      expectedArabicStatus: 'segmented',
      expectedArabicBodyPrefix: 'قرأت على أبي عمر الصنعان',
    },
    {
      bookId: 'Al-Khisal-Saduq',
      id: 2,
      url: 'https://www.thaqalayn-api.net/api/Al-Khisal-Saduq/2',
      category: 'Part 1: On One-Numbered Characteristics',
      chapter: '1. God is One and Only',
      englishText:
        '1-1 Abul Abbas Muhammad ibn Ibrahim ibn Ishaq al-Taleqani - may God be pleased with him - narrated that Muhammad ibn Sa’id ibn Yahya al-Bazury quoted on the authority of Ibrahim ibn al-Haysam al-Baladi, on the authority of his father, on the authority of Al-Muafi ibn Imran, on the authority of Israel, on the authority of Al-Miqdam ibn Sharik ibn Hani, on the authority of his father, “A Bedouin (Arab) stood near the Commander of the Faithful Imam Ali (MGB) on the day of the Battle of Jamal and asked, ‘O Commander of the Faithful! Do you say that God is One?’ The people rushed unto him and said, ‘O Bedouin! Don’t you see the condition of the Commander of the Faithful (MGB)? His mind is busy with several matters. It is not the time to ask such questions.’ The Commander of the Faithful (MGB) said, ‘Leave him alone. This Bedouin wants just what we want from this tribe.’ The Imam (MGB) then said, ‘O Bedouin! There are four meanings implied for ‘God is One.’ Two of these implications are not proper for God the Almighty, while the other two hold true. The two implications that are not proper are:1- To say that ‘He is One’ in the sense of counting in numbers. This is not proper since what has no second cannot be counted in numbers. Don’t you see that whoever says ’God is the third of the three’ is an infidel.2- To say that ‘He is One’ to imply that He is one of the people implicitly saying that He is of a type of gender. This is not proper either since it is a form of comparison while our Lord the Sublime is too great to make this (comparison).However, the two implied meanings that hold true are:3- To say that ‘He is One’ to imply that He is One and there exists nothing similar to Him. Our Lord is like this.4- To say that ‘He is One’ to imply that He, the Exalted the Sublime, is essentially One. He is not divisible in the outside world, in the mind, or in the imagination. Our Lord, the Exalted the Sublime is like this.’”',
      arabicText:
        '1-1 حدثنا أبوالعباس محمد بن إبراهيم بن أسحاق الطالقاني رضي الله  تعالى عنه قال: حدثنا محمد بن سعيد بن يحيى البزوري، قال: حدثنا إبراهيم بن الهيثم البلدي، قال: حدثنا أبي، عن المعافى بن عمران، عن إسرائيل، عن المقدام بن شريح بن هانئ، عن أبيه قال: إن أعرابيا قام يوم الجمل إلى أمير المؤمنين عليه السلام فقال: يا أمير المؤمنين أتقول: إن الله واحد؟ قال: فحمل الناس عليه، وقالوا: يا أعرابي أما ترى ما فيه أمير المؤمنين من تقسم القلب؟ فقال أمير المؤمنين عليه السلام: دعوه فإن الذي يريده الاعرابي هو الذي نريده من القوم، ثم قال: يا أعرابي إن القول في أن الله واحد على أربعة أقسام، فوجهان منها لا يجوزان على الله عز وجل ووجهان يثبتان فيه، فأما اللذان لا يجوزان عليه فقول القائل: "واحد" يقصد به باب الاعداد، فهذا ما لا يجوز لان ما لا ثاني له لا يدخل في باب الاعداد، أما ترى أنه كفر من قال: "إنه ثالث ثلاثة". وقول القائل: "هو واحد من الناس" يريد به النوع من الجنس، فهذا ما لا يجوز لانه تشبيه، وجل ربنا وتعالى عن ذلك. وأما الوجهان اللذان يثبتان فيه فقول القائل "هو واحد ليس له في الاشياء شبه" كذلك ربنا، وقول القائل: إنه عز وجل أحدي المعنى، يعني به أنه لا ينقسم في وجود ولا عقل ولا وهم، كذلك ربنا عز وجل',
      expectedEnglishStatus: 'segmented',
      expectedEnglishBodyPrefix: 'A Bedouin (Arab) stood n',
      expectedArabicStatus: 'segmented',
      expectedArabicBodyPrefix: 'إن أعرابيا قام يوم الجمل',
    },
    {
      bookId: 'Al-Khisal-Saduq',
      id: 3,
      url: 'https://www.thaqalayn-api.net/api/Al-Khisal-Saduq/3',
      category: 'Part 1: On One-Numbered Characteristics',
      chapter: '2. Abandoning the Present to Attain the Promised',
      englishText:
        '1-2 (The compiler of the book narrated) narrated that his father – may God be pleased with him - narrated that Sa’ed ibn Abdullah quoted on the authority of Ahmad ibn Muhammad ibn Isa, on the authority of his father, on the authority of Abdullah ibn al-Muqayrih, on the authority of Isma’il ibn Muslim al-Sakoony, on the authority of As-Sadiq Ja’far ibn Muhammad (MGB), on the authority of his father, on the authority of his forefathers, on the authority of Ali (MGB) that God’s Prophet (MGB) said, “Blessed be the one who abandons the present lust to attain the unseen promised reward.”',
      arabicText:
        '1-2 حدثنا أبي رضي الله عنه قال: حدثنا سعد بن عبد الله، عن أحمد بن محمد بن عيسى، عن أبيه، عن عبد الله بن المغيرة، عن إسماعيل بن مسلم السكوني، عن الصادق جعفر بن محمد، عن أبيه، عن آبائه، عن علي عليهم السلام قال: قال رسول الله صلى الله عليه وآله:"طوبى لمن ترك شهوة حاضرة لموعود لم يره ."',
      expectedEnglishStatus: 'unsegmented',
      expectedArabicStatus: 'segmented',
      expectedArabicBodyPrefix: 'قال رسول الله صلى الله ع',
    },
    {
      bookId: 'Al-Khisal-Saduq',
      id: 50,
      url: 'https://www.thaqalayn-api.net/api/Al-Khisal-Saduq/50',
      category: 'Part 1: On One-Numbered Characteristics',
      chapter:
        '41. The Most Wicked People Are Those Who Are Respected for Possessing One Characteristic',
      englishText:
        '1-49 Muhammad ibn al-Hassan ibn Ahmad ibn al-Walid - may God have Mercy upon him - narrated that Muhammad ibn al-Hassan al-Saffar quoted on the authority of Ahmad ibn Muhammad ibn Isa, on the authority of Bakr ibn Salih, on the authority of Al-Hassan ibn Ali, on the authority of Abdullah , on the authority of Al-Hussein ibn Yazid al-Nawfaly, on theauthority of Isma’il ibn Abi Zyad , on the authority of Ja’far ibn Muhammad, on the authority of his father, on the authority of his forefathers, on the authority of Ali (MGB) that the Prophet (MGB) said, “The most wicked people in my nation are those who are respected for fear of their wickedness. Whoever the people respect due to fear of his wickedness is not from my nation.”',
      arabicText:
        '1-49 حدثنا محمد بن الحسن بن أحمد بن الوليد - رحمه الله - قال: حدثنا محمد بن الحسن الصفار، عن أحمد بن محمد بن عيسى، عن بكر بن صــالح، عن الحسنبن علي عن عبد الله قال: حدثني الحسين بن يزيد النوفلي ، عن إسماعيل بن أبي زياد، عن جعفر بن محمد، عن أبيه، عن آبائه، عن علي عليهم السلام، عن النبي صلى الله عليه وآله أنه قال: ألا إن شرار أمتي الذين يكرمون مخافة شرهم ألا ومن أكرمه الناس اتقاء شره فليس مني',
      expectedEnglishStatus: 'segmented',
      expectedEnglishBodyPrefix: 'The most wicked people i',
      expectedArabicStatus: 'unsegmented',
    },
    {
      bookId: 'Al-Khisal-Saduq',
      id: 500,
      url: 'https://www.thaqalayn-api.net/api/Al-Khisal-Saduq/500',
      category: 'Part 3: On Three-Numbered Characteristics',
      chapter: '202. The Light that is Divided into Three Parts',
      englishText:
        '3-258 Abu Ali al-Hassan ibn Ali ibn Muhammad al-Attar narrated that Muhammad ibn Ali ibn Isma’il ibn al-Hussein ibn al-Qasim ibn al-Hassan ibn Zayd (ibn al-Hassan) ibn al-Hassan ibn Ali ibn Abi Talib (MGB) quoted Muhammad ibn Amer al-Nahavandi, on the authority of Amr ibn Abdus al-Mohandis, on the authority of Hani ibn al-Mutevakil, on the authority of Muhammad ibn Ali ibn Ayaz ibn Abdullah ibn Abi Raf’e, on the authority of his father, on the authority of his grandfather, on the authority of Abi Ayoob Al-Ansari that God’s Prophet (MGB) said, “When the Honorable the Exalted God created Paradise, He created it from the Light of the Throne. Then God took some of that Light and spread it. I received one-third of that Light. One-third of it reached Fatimah (MGB). One-third reached Ali (MGB) and the members of his household (MGB). Whoever is touched by this Light shall fall in love with the Household of Muhammad. Whoever is untouched by this Light is in darkness being outside the friendship of the Household of Muhammad.”',
      arabicText:
        '3-258 حدثنا أبوعلي الحسن بن علي بن محمد العطار قال: حدثنا محمد بن علي بن إسماعيل بن الحسين بن القاسم بن الحسن بن زيد [بن الحسن] بن الحسن بن علي بن أبي طالب عليهم السلام قال: حدثنا علي بن محمد بن عامر النهاوندي، عن عمر [و] ابن عبدوس المهندس قال: حدثنا هانئ بن المتوكل، عن محمد بن علي بن عياض بن عبد الله ابن أبي رافع، عن أبيه، عن جده، عن أبي أيوب الانصاري قال: قال رسول الله صلى الله عليه وآله: لما خلق الله عز وجل الجنة خلقها من نور العرش، ثم أخذ من ذلك النور فقذفه فأصابني ثلث النور، وأصاب فاطمة ثلث النور، وأصاب عليا وأهل بيته ثلث النور، فمن أصابه من ذلك النور اهتدى إلى ولاية آل محمد، ومن لم يصبه من ذلك النور ضل عن ولاية آل محمد',
      expectedEnglishStatus: 'segmented',
      expectedEnglishBodyPrefix: 'When the Honorable the E',
      expectedArabicStatus: 'segmented',
      expectedArabicBodyPrefix: 'قال رسول الله صلى الله ع',
    },
    {
      bookId: 'Fadail-al-Shia-Saduq',
      id: 1,
      url: 'https://www.thaqalayn-api.net/api/Fadail-al-Shia-Saduq/1',
      category: 'Content',
      chapter: '1. Hadith',
      englishText:
        ' My father (d) related to us from Abdullah bin al-Hussein al-Mueddib from Ahmed bin Ali al-Isfahani from Mohammed bin Aslam at-Tusi from Abu Rajaa from Hemmad bin Zaid from Abdirrahman as-Sarraj from Nafii that Ibn Omar said: When we asked him about Ali bin Abi Talib, the Prophet (s) was angry and said: Why do some people mention that one whose rank in the sight of Allah is as same as mine?He who loves Ali loves me, and Allah will accept him who loves me, and whomever Allah accepts will be rewarded with Paradise. Whoever loves Ali will not depart this world before he drinks from the Divine River of Kawthar, eats from the Divine Tree of Tuba, and sees his place in Paradise. Whoever loves Ali will have his prayers, fasting, and worship accepted and will have his supplications responded. Whoever loves Ali, the angels will seek Allah’s forgiveness for him and the eight portals of Paradise will all be opened before him so that he can choose the one which takes him to Paradise with being maintained to the Judgment. Whoever loves Ali, Allah will give him his record (of deeds) in his right hand and will call him to account in the same way as He calls His prophets. Whoever loves Ali; Allah will alleviate for him the agonies of death and will change his grave into a garden of Paradise. Whoever loves Ali, Allah will give him in marriage women of Paradise as many as the arteries of his body, will grant him the right to intercede for eighty individuals from his family members, and will give him women and cities of Paradise as many as the hairs of his body. Whoever loves Ali, Allah will send the Angel of Death to him in the same way as He sends him to the prophets, will save him from the horrible interrogation of Munkar and Nakeer, will lighten his heart, will whiten his face, and will join him with Hamza; the master of the shahids. Whoever loves Ali, Allah will save him from the fire (of Hell.) Whoever loves Ali, Allah will place wisdom in his heart firmly, will make the truth slide on his tongue, and will open before him the doors to His mercy. Whoever loves Ali will be called ’the prisoner of Allah’ in the heavens and the earth. Whoever loves Ali, an angel from beneath the Divine Throne will call at him: O servant of Allah, make a new start, for Allah has forgiven all of your sins. Whoever loves Ali will attend on the Day of Resurrection with a face as bright as the full moon. Whoever loves Ali will be crowned and will be dressed the garment of honor. Whoever loves Ali will pass the Path like the swift lightning. Whoever loves Ali will be granted an acquittance from Hell, a permit to pass the Path, and a security against the punishment. Besides, no record of judgment will be opened for him, no balance (for weighing his good acts and evil acts for identifying which one is more) will be maintained for him, and it will be said to him, ’Enter Paradise without judgment.’ Whoever loves Ali, the angels will shake hands with him, the prophets will visit him, and Allah will settle all of his needs. Whoever loves the family of Mohammed will be saved from the Judgment, the Balance, and the Path. Whoever dies on the love for the family of Mohammed, I guarantee for him a place in Paradise with the prophets. Whoever dies on the hatred for the family of Mohammed will never smell the essence of Paradise. ((Abu Rajaa commented: Hemmad bin Zaid used to take pride in this, for he considered it as the only hope.))',
      arabicText:
        ' حدّثنا أبي رضى الله عنه، قال: حدّثنا عبد الله بن الحسين المؤدّب، عن أحمد بن عليّ الأصفهاني، عن محمّد بن أسلم الطوسي، قال: حدّثنا أبو رجاء عن حمّاد بن زيد، عن عبد الرحمن السرّاج عن نافع، عن ابن عمر قال: سألنا النبي صلّى الله عليه وآله عن علي بن أبي طالب عليه السلام؟ فغضب صلّى الله عليه وآله ثمّ قال: ما بال أقوام يذكرون مَن منزلته مِن الله كمنزلتي? ألا ومن أحبّ عليّاً فقد أحبّني، ومن أحبّني فقد رضي الله عنه، ومن رضي الله عنه كافأه الجنّة. ألا ومن أحبّ عليّاً لا يخرج من الدنيا حتّى يشرب من الكوثر، ويأكل من طوبى، ويرى مكانه في الجنّة. ألا ومن أحبّ عليّاً قبل صلاته وصيامه وقيامه، واستجاب له دعاءه. ألا ومن أحب عليّاً استغفرت له الملائكة وفتحت له أبواب الجنّة الثمانية يدخلها من أيّ باب شاء بغير حساب. ألا ومن أحبّ عليّاً أعطاه الله كتابه بيمينه وحاسبه حساب الأنبياء. ألا ومن أحبّ عليّاً هوّن الله عليه سكرات الموت، وجعل قبره روضة من رياض الجنّة. ألا ومن أحبّ عليّاً أعطاه الله بكلّ عرق في بدنه حوراء، وشفّع في ثمانين من أهل بيته، وله بكلّ شعرة في بدنه حوراء ومدينة في الجنّة. ألا ومن أحب عليّاً بعث الله إليه ملك الموت كما يبعث إلى الأنبياء، ودفع الله عنه هول منكر ونكير، ونوّر قلبه وبيّض وجهه، وكان مع حمزة سيّد الشهداء. ألا ومن أحبّ عليّاً نجّاه الله من النار. ألا ومن أحبّ عليّاً أثبت الله في قلبه الحكمة، وأجرى على لسانه الصواب، وفتح الله عليه أبواب الرحمة. ألا ومن أحبّ عليّاً سمّي في السماوات والأرض أسير الله. ألا ومن أحبّ عليّاً ناداه ملك من تحت العرش: يا عبد الله استأنف العمل، فقد غفر الله لك الذنوب كلّها. ألا ومن أحبّ عليّاً جاء يوم القيامة ووجهه كالقمر ليلة البدر. ألا ومن أحب عليّاً وضع على رأسه تاج الملك، واُلبس حلّة الكرامة. ألا ومن أحبّ عليّاً جاز على الصراط كالبرق الخاطف. ألا ومن أحبّ عليّاً كتب له براءة من النار وجواز على الصراط وأمان من العذاب ولم ينشر له ديوان ولم ينصب له ميزان وقيل له: ادخل الجنّة بلا حساب. ألا ومن أحبّ عليّاً صافحته الملائكة وزارته الأنبياء وقضى الله له كلّ حاجة. ألا ومن أحبّ آل محمد أمِنَ من الحساب، والميزان، والصراط. ألا ومن مات على حبّ آل محمد فأنا كفيله بالجنّة مع الأنبياء. ألا ومن مات على بغض آل محمد لم يشمّ رائحة الجنّة. قال أبو رجاء: كان حمّاد بن زيد يفتخر بهذا ويقول هو الأمل.',
      expectedEnglishStatus: 'unsegmented',
      expectedArabicStatus: 'segmented',
      expectedArabicBodyPrefix: 'ما بال أقوام يذكرون مَن ',
    },
    {
      bookId: 'Fadail-al-Shia-Saduq',
      id: 20,
      url: 'https://www.thaqalayn-api.net/api/Fadail-al-Shia-Saduq/20',
      category: 'Content',
      chapter: '20. Hadith',
      englishText:
        ' (The same previous series of relaters)… from Sulaiman ad-Dailami related from Abu Bassir from Abu Abdullah (a) that Amir ul-Mu’minin (a) said: "I am the shepherd-the shepherd of people. Is it acceptable that a shepherd does not identify his sheep?" Juwairiya stood up and asked: "O Amir ul-Mu’minin, who are your sheep?" He (a) answered: "My sheep are pale-faced and dry-lipped because of the mention of Allah."',
      arabicText:
        ' وبهذا الاسناد عن سليمان الديلمي، عن أبي بصير، عن أبي عبد الله عليه السلام قال: قال أمير المؤمنين عليه السلام: أنا الراعي، راعى الأنام، أفترى الراعي لا يعرف غنمه؟ قال: فقام إليه جويرية وقال: يا أمير المؤمنين فمن غنمك؟ قال: صفر الوجوه، ذبل الشفاه من ذكر الله.',
      expectedEnglishStatus: 'segmented',
      expectedEnglishBodyPrefix: 'I am the shepherd-the sh',
      expectedArabicStatus: 'segmented',
      expectedArabicBodyPrefix: 'قال أمير المؤمنين عليه ا',
    },
    {
      bookId: 'Fadail-al-Shia-Saduq',
      id: 30,
      url: 'https://www.thaqalayn-api.net/api/Fadail-al-Shia-Saduq/30',
      category: 'Content',
      chapter: '30. Hadith',
      englishText:
        ' (The same previous series of relaters) …from al-Hasan bin Ali from Aassim bin Hamid that Abu Ishaq an-Nahawi (the grammarian) said that he heard Abu Abdullah (a) saying: Allah educated His Prophet (s) as He liked for him. He says: "You have attained a high moral standard (68:4)." Allah then authorized him to represent Him. He says: "Take only what the Messenger gives to you and desist from what he forbids you (59:7)." "One who obeys the Messenger has certainly obeyed Allah (4:80)." In the same manner, the Prophet (s) authorized Ali (a) to represent him and deposited with him (all the religious affairs). You submitted (to this authority) while the others denied. By Allah I swear, we do love you to say when we say and keep silent when we keep silent. We are the mediators between Allah and you. Allah has never made any goodness lie in the contradiction to His commandments.',
      arabicText:
        ' وبهذا الاسناد، عن الحسن بن عليّ، عن عاصم بن حميد، عن أبي إسحاق النحوي قال: سمعت أبا عبد الله عليه السلام يقول: إنّ الله أدّب نبيّه صلّى الله عليه وآله على محبّته فقال: (وَإِنَّكَ لَعَلَى خُلُق عَظِيم). ثمّ فوّض إليه فقال: (وَمَا آتَاكُمُ الرَّسُولُ فَخُذُوهُ وَمَا نَهَاكُمْ عَنْهُ فَانْتَهُوا). وقال: (مَنْ يُطِعِ الرَّسُولَ فَقَدْ أَطَاعَ اللهَ.) وإنّ رسول الله صلّى الله عليه وآله فوّض إلى عليّ عليه السلام فائتمنه فسلّمتم وجحد الناس. فوالله لنحبّكم أن تقولوا إذا قلنا، وتصمتوا إذا صمتنا، ونحن فيما بينكم وبين الله، والله ما جعل لأحد من خير في خلاف أمره.',
      expectedEnglishStatus: 'segmented',
      expectedEnglishBodyPrefix: 'You have attained a high',
      expectedArabicStatus: 'segmented',
      expectedArabicBodyPrefix: 'سمعت أبا عبد الله عليه ا',
    },
    {
      bookId: 'Fadail-al-Shia-Saduq',
      id: 40,
      url: 'https://www.thaqalayn-api.net/api/Fadail-al-Shia-Saduq/40',
      category: 'Content',
      chapter: '40. Hadith',
      englishText:
        ' My father (r) said that Sa’d bin Abdullah narrated to him… that Mansour as-Sayqal said: I was with Abu Abdullah (a) in his pavilion in Mina (during the season of the hajj) when he looked at people and said: They eat, dress, and marry illegally. But you eat, dress, and marry legally. By Allah, it is only you whose hajj is valid and whose deeds are accepted.',
      arabicText:
        ' أبى رحمه الله قال: حدّثني سعد بن عبد الله بإسناد يرفعه، عن منصور الصيقل، قال: كنت عند أبي عبد الله عليه السلام في فسطاطه بمنى، فنظر إلى الناس فقال: يأكلون الحرام، ويلبسون الحرام، وينكحون الحرام. ولكن أنتم تأكلون الحلال، وتلبسون الحلال وتنكحون الحلال لا والله ما يحجّ غيركم ولا يتقبّل إلاّ منكم.',
      expectedEnglishStatus: 'unsegmented',
      expectedArabicStatus: 'segmented',
      expectedArabicBodyPrefix: 'كنت عند أبي عبد الله علي',
    },
    {
      bookId: 'Kamil-al-Ziyarat-Qummi',
      id: 2,
      url: 'https://www.thaqalayn-api.net/api/Kamil-al-Ziyarat-Qummi/2',
      category: 'Content',
      chapter:
        '1. The Reward for the Ziyārah of the Messenger of Allāh (s.a.a.w.), the Commander of the Believers (a.s.), and Imams Ĥasan and Ĥusain (a.s.)',
      englishText:
        '1. My father narrated to me from Sa’d ibn ‘Abdillāh ibn Abǐ Khalaf Al-Ash’ari, from Aĥmad ibn Muĥammad ibn ‘Isā, from Muĥammad ibn Khālid Al-Barqi, from Qāsim ibn Yaĥyā, from his grandfather Ĥasan ibn Rāshid, from ‘Abdillāh ibn Sinān, who said: Abū ‘Abdillāh (Imam Šādiq (a.s.)) said: (One day) while Ĥusain ibn ‘Ali (a.s.) was sitting on the lap of the Messenger of Allāh (s.a.a.w.), he raised his head and said, “O father! What is the reward for those who come to your ZIYĀRAH after your death?” The Messenger of Allāh (s.a.a.w.) replied: O my son! Those who come to my Ziyārah after my death will be rewarded with Paradise; those who come to the Ziyārah of your father after his death will be rewarded with Paradise; those who come to the Ziyārah of your brother after his death will be rewarded with Paradise; and those who come to your Ziyārah after your death will be rewarded with Paradise.',
      arabicText:
        '1 أَخْبَرَنَا أَبُو الْقَاسِمِ جَعْفَرُ بْنُ مُحَمَّدِ بْنِ قُولَوَيْهِ الْقُمِّيُّ الْفَقِيهُ قَالَ حَدَّثَنِي أَبِي (رحمه الله) عَنْ سَعْدِ بْنِ عَبْدِ اللَّهِ بْنِ أَبِي خَلَفٍ الْأَشْعَرِيِّ عَنْ أَحْمَدَ بْنِ مُحَمَّدِ بْنِ عِيسَى عَنْ مُحَمَّدِ بْنِ خَالِدٍ الْبَرْقِيِّ عَنْ قَاسِمِ بْنِ يَحْيَى عَنْ جَدِّهِ الْحَسَنِ بْنِ رَاشِدٍ عَنْ عَبْدِ اللَّهِ بْنِ سِنَانٍ عَنْ أَبِي عَبْدِ اللَّهِ (ع) قَالَ بَيْنَمَا الْحُسَيْنُ بْنُ عَلِيٍّ (ع) فِي حَجْرِ رَسُولِ اللَّهِ (ص) إِذْ رَفَعَ رَأْسَهُ فَقَالَ لَهُ يَا أَبَتِ مَا لِمَنْ زَارَكَ بَعْدَ مَوْتِكَ فَقَالَ يَا بُنَيَّ مَنْ أَتَانِي زَائِراً بَعْدَ مَوْتِي فَلَهُ الْجَنَّةُ وَ مَنْ أَتَى أَبَاكَ زَائِراً بَعْدَ مَوْتِهِ فَلَهُ الْجَنَّةُ وَ مَنْ أَتَى أَخَاكَ زَائِراً بَعْدَ مَوْتِهِ فَلَهُ الْجَنَّةُ وَ مَنْ أَتَاكَ زَائِراً بَعْدَ مَوْتِكَ فَلَهُ الْجَنَّةُ',
      expectedEnglishStatus: 'segmented',
      expectedEnglishBodyPrefix: 'O father! What is the re',
      expectedArabicStatus: 'segmented',
      expectedArabicBodyPrefix: 'بَيْنَمَا الْحُسَيْنُ بْ',
    },
    {
      bookId: 'Kamil-al-Ziyarat-Qummi',
      id: 4,
      url: 'https://www.thaqalayn-api.net/api/Kamil-al-Ziyarat-Qummi/4',
      category: 'Content',
      chapter:
        '1. The Reward for the Ziyārah of the Messenger of Allāh (s.a.a.w.), the Commander of the Believers (a.s.), and Imams Ĥasan and Ĥusain (a.s.)',
      englishText:
        '3. My father and Muĥammad ibn Ya’qūb both narrated to me from Aĥmad ibn Idrǐs, from someone whose name he mentioned, from Muĥammad ibn Sinān, from Muĥammad ibn ‘Ali, who narrated that: The Messenger of Allāh (s.a.a.w.) said (to ‘Ali (a.s.)): O ‘Ali! I guarantee those who come to my Ziyārah during my life or after my death, or come to your Ziyārah during your life or after your death, or go to the Ziyārah of your two sons during their lives or after their death, that I will save them from the terrors and difficulties of the Day of Judgment and that I will take them with me to my position.',
      arabicText:
        '3 حَدَّثَنِي أَبِي (رحمه الله) وَ مُحَمَّدُ بْنُ يَعْقُوبَ عَنْ أَحْمَدَ بْنِ إِدْرِيسَ عَمَّنْ ذَكَرَهُ عَنْ مُحَمَّدِ بْنِ سِنَانٍ عَنْ مُحَمَّدِ بْنِ عَلِيٍّ رَفَعَهُ قَالَ قَالَ رَسُولُ اللَّهِ (ص) يَا عَلِيُّ مَنْ زَارَنِي فِي حَيَاتِي أَوْ بَعْدَ مَوْتِي أَوْ زَارَكَ فِي حَيَاتِكَ أَوْ بَعْدَ مَوْتِكَ أَوْ زَارَ ابْنَيْكَ فِي حَيَاتِهِمَا أَوْ بَعْدَ مَوْتِهِمَا ضَمِنْتُ لَهُ يَوْمَ الْقِيَامَةِ أَنْ أُخَلِّصَهُ مِنْ أَهْوَالِهَا وَ شَدَائِدِهَا حَتَّى أُصَيِّرَهُ مَعِي فِي دَرَجَتِي',
      expectedEnglishStatus: 'unsegmented',
      expectedArabicStatus: 'segmented',
      expectedArabicBodyPrefix: 'قَالَ رَسُولُ اللَّهِ (ص',
    },
    {
      bookId: 'Kamil-al-Ziyarat-Qummi',
      id: 50,
      url: 'https://www.thaqalayn-api.net/api/Kamil-al-Ziyarat-Qummi/50',
      category: 'Content',
      chapter:
        '6. The Rewards and the Merits of Going to the Mosques and the Graves in Madǐnah',
      englishText:
        '4. It is narrated from one of the Imams (a.s.) who said: If you are going to stay in Madǐnah for three days, establish your prayers in the complete format. The same applies to staying in Makkah. If you are going to stay in Madǐnah for three days, fast three days, starting on a Wednesday. Pray Tuesday night next to the Pillar of Repentance (in the Mosque of the Prophet (s.a.a.w.)) which is where Abū Lubābah tied himself until his forgiveness was revealed from the heavens. Then on Wednesday, (fast and) sit by the same pillar all day. At night, come next to the grave of the Prophet (s.a.a.w.) and spend that night and the next day there, fasting on Thursday. Then on Thursday night, come to the pillar next to the grave of the Prophet (s.a.a.w.) and establish prayers there throughout the night and throughout the day Friday. You should also fast on Friday. If possible, do not speak during these three days, except to say that which you have to say, and do not leave the mosque unless it is necessary. If you can, do not sleep at night or during the day, for this will add to the grace of this act. Then finally on Friday, praise Allāh, sanctify Him, send blessing on the Prophet (s.a.a.w.), and ask for your needs. The following should be recited along with your other supplications:                                . O Allāh! I come to You through Your Prophet, Muĥammad, the Prophet of Mercy, to fulfill all of my needs, from the smallest to the greatest. And (I ask You to fulfill) those needs which I hastened in asking and begging for, and (also to fulfill) those needs which I did not hasten to ask for, and (those needs) which I did not even ask to be fulfilled.',
      arabicText:
        '4 وَ رُوِيَ عَنْ بَعْضِهِمْ قَالَ إِذَا كَانَ لَكَ مُقَامٌ بِالْمَدِينَةِ ثَلَاثَةَ أَيَّامٍ فَأَتِمَّ الصَّلَاةَ وَ كَذَلِكَ أَيْضاً بِمَكَّةَ وَ إِنْ أَقَمْتَ ثَلَاثَةَ أَيَّامٍ فَأَتِمَّ الصَّلَاةَ وَ إِذَا كَانَ لَكَ مُقَامٌ بِالْمَدِينَةِ ثَلَاثَةَ أَيَّامٍ صُمْتَ ثَلَاثَةَ أَيَّامٍ صُمْتَ يَوْمَ الْأَرْبِعَاءِ وَ صَلِّ لَيْلَةَ الْأَرْبِعَاءِ عِنْدَ أُسْطُوَانَةِ التَّوْبَةِ وَ هِيَ أُسْطُوَانَةُ أَبِي لُبَابَةَ الَّتِي كَانَ رَبَطَ إِلَيْهَا نَفْسَهُ حَتَّى نَزَلَ عُذْرُهُ مِنَ السَّمَاءِ وَ تَقْعُدُ عِنْدَهَا يَوْمَ الْأَرْبِعَاءِ ثُمَّ تَأْتِي لَيْلَةَ الْخَمِيسِ الَّتِي تَلَاهَا مِمَّا يَلِي مَقَامَ النَّبِيِّ (ص) فَتَقْعُدُ عِنْدَهَا لَيْلَتَكَ وَ يَوْمَكَ وَ تَصُومُ يَوْمَ الْخَمِيسِ ثُمَّ تَأْتِي الْأُسْطُوَانَةَ الَّتِي تَلِي مَقَامَ النَّبِيِّ (ص) لَيْلَةَ الْجُمُعَةِ فَتُصَلِّي عِنْدَهَا لَيْلَتَكَ وَ يَوْمَكَ وَ تَصُومُ فِيهِ يَوْمَ الْجُمُعَةِ فَإِنِ اسْتَطَعْتَ أَنْ لَا تَتَكَلَّمَ بِشَيْءٍ فِي هَذِهِ الثَّلَاثَةِ أَيَّامٍ إِلَّا مَا لَا بُدَّ لَكَ مِنْهُ وَ لَا تَخْرُجَ مِنَ الْمَسْجِدِ إِلَّا لِحَاجَةٍ وَ لَا تَنَامَ فِي اللَّيْلِ وَ لَا فِي النَّهَارِ [فِي لَيْلٍ وَ نَهَارٍ] فَافْعَلْ فَإِنَّهُ أَفْضَلُ [فَإِنَّ ذَلِكَ مِمَّا تُعَدُّ فِيهِ الْفَضْلُ] ثُمَّ احْمَدِ اللَّهَ فِي يَوْمِ الْجُمُعَةِ وَ أَثْنِ عَلَيْهِ وَ صَلِّ عَلَى النَّبِيِّ وَ سَلْ حَاجَتَكَ وَ لْيَكُنْ فِيمَا تَقُولُ اللَّهُمَّ مَا كَانَتْ لِي إِلَيْكَ مِنْ حَاجَةٍ سَارَعْتُ أَنَا فِي طَلَبِهَا وَ الْتِمَاسِهَا- أَوْ حَاجَةٍ لَمْ أُسْرِعْ سَأَلْتُكَهَا [أَوْ لَمْ أَسْأَلْكَهَا] فَإِنِّي أَتَوَجَّهُ إِلَيْكَ بِنَبِيِّكَ مُحَمَّدٍ ص نَبِيِّ الرَّحْمَةِ فِي قَضَاءِ حَوَائِجِي صَغِيرِهَا وَ كَبِيرِهَا',
      expectedEnglishStatus: 'segmented',
      expectedEnglishBodyPrefix: 'If you are going to stay',
      expectedArabicStatus: 'unsegmented',
    },
    {
      bookId: 'Kamil-al-Ziyarat-Qummi',
      id: 100,
      url: 'https://www.thaqalayn-api.net/api/Kamil-al-Ziyarat-Qummi/100',
      category: 'Content',
      chapter:
        '13. The Merits of the Euphrates River, Drinking from Its Water, and Performing Ghusl in It',
      englishText:
        '9. Muĥammad ibn Ĥasan ibn ‘Ali ibn Mahziyār narrated to me from his father, from his grandfather ‘Ali ibn Mahziyār, from Ĥasan ibn Sa’ǐd, from ‘Ali ibn Ĥakam, from Rabǐ’ ibn Muĥammad Al-Musli, from ‘Abdillāh ibn Sulaymān, who said: When Abū ‘Abdillāh (Imam Šādiq (a.s.)) came to Kūfah during the time of Abil ‘Abbās, he was on his mount and was wearing his traveling attire. He stopped on the bridge of Kūfah and asked his servant to give him some water. So the servant took a jug and filled it (from the Euphrates River) and gave it to the Imam (a.s.). The Imam (a.s.) started drinking, and (as he was drinking) the water spilled from the two corners of his mouth onto his beard and onto his clothes. Then the Imam (a.s.) asked for some more water. The servant refilled the jug and gave it to the Imam (a.s.). After the Imam (a.s.) drank the water, he praised Allāh and said: What a blessed river this river is! Verily every day seven drops of water fall from Paradise into it. If people knew of the blessings of this river, they would build their tents on its shores. Verily if it was not for that which enters this river from the sinners, no ill person would submerge himself in it without being cured.',
      arabicText:
        '9 حَدَّثَنِي مُحَمَّدُ بْنُ الْحَسَنِ بْنِ عَلِيِّ بْنِ مَهْزِيَارَ عَنْ أَبِيهِ عَنْ جَدِّهِ عَلِيِّ بْنِ مَهْزِيَارَ عَنِ الْحَسَنِ بْنِ سَعِيدٍ عَنْ عَلِيِّ بْنِ الْحَكَمِ عَنْ رَبِيعِ بْنِ مُحَمَّدٍ الْمُسْلِيِّ عَنْ عَبْدِ اللَّهِ بْنِ سُلَيْمَانَ قَالَ لَمَّا قَدِمَ أَبُو عَبْدِ اللَّهِ (ع) الْكُوفَةَ فِي زَمَنِ أَبِي الْعَبَّاسِ فَجَاءَ عَلَى دَابَّتِهِ فِي ثِيَابِ سَفَرِهِ- حَتَّى وَقَفَ عَلَى جِسْرِ الْكُوفَةِ ثُمَّ قَالَ لِغُلَامِهِ اسْقِنِي فَأَخَذَ كُوزَ مَلَّاحٍ فَغَرَفَ لَهُ بِهِ فَأَسْقَاهُ فَشَرِبَ وَ الْمَاءُ يَسِيلُ مِنْ شِدْقَيْهِ وَ عَلَى لِحْيَتِهِ وَ ثِيَابِهِ ثُمَّ اسْتَزَادَهُ فَزَادَهُ فَحَمِدَ اللَّهَ ثُمَّ قَالَ نَهَرُ مَاءٍ مَا أَعْظَمَ بَرَكَتَهُ أَمَا إِنَّهُ يَسْقُطُ فِيهِ كُلَّ يَوْمٍ سَبْعُ قَطَرَاتٍ مِنَ الْجَنَّةِ أَمَا لَوْ عَلِمَ النَّاسُ مَا فِيهِ مِنَ الْبَرَكَةِ لَضَرَبُوا الْأَخْبِيَةَ عَلَى حَافَتَيْهِ أَمَا لَوْ لَا مَا يَدْخُلُهُ مِنَ الْخَاطِئِينَ مَا اغْتَمَسَ فِيهِ ذُو عَاهَةٍ إِلَّا بَرَأَ',
      expectedEnglishStatus: 'segmented',
      expectedEnglishBodyPrefix: 'When Abū ‘Abdillāh (Imam',
      expectedArabicStatus: 'segmented',
      expectedArabicBodyPrefix: 'لَمَّا قَدِمَ أَبُو عَبْ',
    },
  ]
