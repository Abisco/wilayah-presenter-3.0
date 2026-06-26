import type { DuasOrgV2Data } from '@wilayah/importers'

// Source: https://www.duas.org/data_v2/dua-ahad.json
// Fetched for review-backed import on 2026-06-26. Do not edit text by hand.
export const duasOrgDuaAhadSourceData = {
  id: 'dua-ahad',
  title: 'Dua Ahad',
  featured: false,
  relatedLinks: [
    {
      text: 'PDF',
      url: 'https://www.duas.org/pdfs/Ahad2.pdf',
    },
    {
      text: 'Card (Arabic)',
      url: 'https://duas.org/pdfs/ahad_arabic.pdf',
    },
    {
      text: 'PPT',
      url: 'https://duas.org/ppt/Dua_al_Ahad_Eng_Urdu_Hindi.pptx',
    },
  ],
  duas: [
    {
      type: 'link-button',
      buttons: [
        {
          text: 'Other versions',
          color: 'green',
          link: 'https://www.duas.org/dua-ahad-second.html',
        },
      ],
    },
    {
      type: 'dua',
      id: 'dua-1',
      title: 'Dua Ahad',
      description:
        '<b>Supplication of Allegiance (Ahad) to Imam Mahdi (ajtfs)</b><hr>\nImam Sadiq (a.s) narrates that “one who recites this supplication for 40 mornings; he will be accounted amongst the helpers of Imam Mahdi (a.t.f.s). And if he happens to die before the reappearance of Imam Mahdi (a.t.f.s), Allah will raise him up from his grave so that he may assist the holy Imam (a.t.f.s).\nFor every word that he recites in this supplication, Allah will grant him 1000 good deeds and will erase from his scroll of deeds 1000 sins”. As the title suggests, this supplication is of allegiance (ahad) to the holy Imam (a.t.f.s). Its recitation every morning ensures the renewal of this covenant as taught by Imam Ali ibne Abi Talib (as)',
      segments: [
        {
          arabic: 'اَللَّهُمَّ رَبَّ ٱلنُّورِ ٱلْعَظِيمِ',
          transliteration: 'allahumma rabba alnnuri al`azimi',
          translation: 'O Allah the Lord of the Great Light,',
        },
        {
          arabic: 'وَرَبَّ ٱلْكُرْسِيِّ ٱلرَّفِيعِ',
          transliteration: 'wa rabba alkursiyyi alrrafi`i',
          translation: 'the Lord of the Elevated Throne,',
        },
        {
          arabic: 'وَرَبَّ ٱلْبَحْرِ ٱلْمَسْجُورِ',
          transliteration: 'wa rabba albahri almasjuri',
          translation: 'the Lord of the swollen ocean,',
        },
        {
          arabic: 'وَمُنْزِلَ ٱلتَّوْرَاةِ وَٱلإِنْجِيلِ وَٱلزَّبُورِ',
          transliteration: 'wa munzila alttawrati wal-injili wallzzaburi',
          translation: 'the Revealer of the Torah, the Gospel, and the Psalms,',
        },
        {
          arabic: 'وَرَبَّ ٱلظِّلِّ وَٱلْحَرُورِ',
          transliteration: 'wa rabba alzzilli walharuri',
          translation: 'the Lord of shade and heat,',
        },
        {
          arabic: 'وَمُنْزِلَ ٱلْقُرْآنِ ٱلْعَظِيمِ',
          transliteration: "wa munzila alqur'ani al`azimi",
          translation: "the Revealer of the Great Qur'an,",
        },
        {
          arabic: 'وَرَبَّ ٱلْمَلاَئِكَةِ ٱلْمُقَرَّبِينَ',
          transliteration: "wa rabba almala'ikati almuqarrabina",
          translation: 'and the Lord of the Archangels,',
        },
        {
          arabic: 'وَٱلأَنْبِيَاءِ وَٱلْمُرْسَلِينَ',
          transliteration: "wal-anbiya'i walmursalina",
          translation: 'the Prophets, and the Messengers:',
        },
        {
          arabic: 'اَللَّهُمَّ إِنِّي أَسْأَلُكَ بِٱسْمِكَ ٱلْكَرِيـمِ',
          transliteration: "allahumma inni as'aluka bismika alkarimi",
          translation: 'O Allah, I beseech You in Your Noble Name,',
        },
        {
          arabic: 'وَبِنُورِ وَجْهِكَ ٱلْمُنِيرِ',
          transliteration: 'wa binuri wajhika almuniri',
          translation: 'in the Light of Your Luminous Face',
        },
        {
          arabic: 'وَمُلْكِكَ ٱلْقَدِيمِ',
          transliteration: 'wa mulkika alqadimi',
          translation: 'and Your Eternal Kingdom.',
        },
        {
          arabic: 'يَا حَيُّ يَا قَيُّومُ',
          transliteration: 'ya hayyu ya qayyumu',
          translation: 'O Ever-living! O Self-Subsistent!',
        },
        {
          arabic:
            'أَسْأَلُكَ بِٱسْمِكَ ٱلَّذِي أَشْرَقَتْ بِهِ ٱلسَّمَاوَاتُ وَٱلأَرَضُونَ',
          transliteration:
            "as'aluka bismika alladhi ashraqat bihi alssamawatu wal-araduna",
          translation:
            'I beseech You in the name of Your Name with which the heavens and the earth have lit up',
        },
        {
          arabic: 'وَبِٱسْمِكَ ٱلَّذِي يَصْلَحُ بِهِ ٱلأَوَّلُونَ وَٱلآخِرُونَ',
          transliteration: 'wa bismika alladhi yasluhu bihi al-awwaluna wal-akhiruna',
          translation:
            'and in Your Name with which the past and the coming generations have become upright!',
        },
        {
          arabic: 'يَا حَيّاً قَبْلَ كُلِّ حَيٍّ',
          transliteration: 'ya hayyan qabla kulli hayyin',
          translation:
            'O He Who has been always alive before the existence of all living things!',
        },
        {
          arabic: 'وَيَا حَيّاً بَعْدَ كُلِّ حَيٍّ',
          transliteration: 'wa ya hayyan ba`da kulli hayyin',
          translation:
            'O He Who shall be alive after the extinction of all living things!',
        },
        {
          arabic: 'وَيَا حَيّاً حِينَ لا حَيُّ',
          transliteration: 'wa ya hayyan hina la hayyu',
          translation:
            'O He Who has been always alive even when there was nothing else alive!',
        },
        {
          arabic: 'يَا مُحْيِيَ ٱلْمَوْتَىٰ وَمُمِيتَ ٱلأَحْيَاءِ',
          transliteration: "ya muhyiya almawta wa mumita al-ahya'i",
          translation:
            'O He Who revives the dead ones and causes the living ones to die!',
        },
        {
          arabic: 'يَا حَيُّ لا إِلٰهَ إِلاَّ أَنْتَ',
          transliteration: 'ya hayyu la ilaha illa anta',
          translation: 'O Ever-living! There is no god save You.',
        },
        {
          arabic:
            'اَللَّهُمَّ بَلِّغْ مَوْلاَنَا ٱلإِمَامَ ٱلْهَادِيَ ٱلْمَهْدِيَّ ٱلْقَائِمَ بِأَمْرِكَ',
          transliteration:
            "allahumma balligh mawlana al-imama alhadiya almahdiyya alqa'ima bi'amrika",
          translation:
            'O Allah, convey to our master Imam al-Mahdi, the guide who is to undertake Your orders,',
        },
        {
          arabic: 'صَلَوَاتُ ٱللَّهِ عَلَيْهِ وَعَلَىٰ آبَائِهِ ٱلطَّاهِرِينَ',
          transliteration: "salawatu allahi `alayhi wa `ala aba'ihi alttahirina",
          translation:
            'may Allah’s blessings be upon him and upon his immaculate fathers,',
        },
        {
          arabic: 'عَنْ جَمِيعِ ٱلْمُؤْمِنِينَ وَٱلْمُؤْمِنَاتِ',
          transliteration: "`an jami`i almu'minina walmu'minati",
          translation: 'on behalf of all of the believing men and women',
        },
        {
          arabic: 'فِي مَشَارِقِ ٱلأَرْضِ وَمَغَارِبِهَا',
          transliteration: 'fi mashariqi al-ardi wa magharibiha',
          translation: 'in the east and west of the earth',
        },
        {
          arabic: 'سَهْلِهَا وَجَبَلِهَا',
          transliteration: 'sahliha wa jabaliha',
          translation: 'and in plains, mountains,',
        },
        {
          arabic: 'وَبَرِّهَا وَبَحْرِهَا',
          transliteration: 'wa barriha wa bahriha',
          translation: 'lands, and seas,',
        },
        {
          arabic: 'وَعَنِّي وَعَنْ وَالِدَيَّ',
          transliteration: 'wa `anni wa `an walidayya',
          translation: 'and on behalf of my parents',
        },
        {
          arabic: 'مِنَ ٱلصَّلَوَاتِ زِنَةَ عَرْشِ ٱللَّهِ',
          transliteration: 'min alssalawati zinata `arshi allahi',
          translation: '(convey to him) blessings that are as weighty as Allah’s Throne,',
        },
        {
          arabic: 'وَمِدَادَ كَلِمَاتِهِ',
          transliteration: 'wa midada kalimatihi',
          translation: 'as much as the ink of His Words,',
        },
        {
          arabic: 'وَمَا أَحْصَاهُ عِلْمُهُ وَأَحَاطَ بِهِ كِتَابُهُ',
          transliteration: 'wa ma ahsahu `ilmuhu wa ahata bihi kitabuhu',
          translation:
            'and as many as that which is counted by His knowledge and encompassed by His Book.',
        },
        {
          arabic: 'اَللَّهُمَّ إِنِّي أُجَدِّدُ لَهُ فِي صَبِيحَةِ يَوْمِي هٰذَا',
          transliteration: 'allahumma inni ujaddidu lahu fi sabihati yawmi hadha',
          translation: 'O Allah, I update to him in the beginning of this day',
        },
        {
          arabic: 'وَمَا عِشْتُ مِنْ أَيَّامِي',
          transliteration: 'wa ma `ishtu min ayyami',
          translation: 'and throughout the days of lifetime a pledge,',
        },
        {
          arabic: 'عَهْداً وَعَقْداً وَبَيْعَةً لَهُ فِي عُنُقِي',
          transliteration: '`ahdan wa `aqdan wa bay`atan lahu fi `unuqi',
          translation: 'a covenant, and allegiance to which I commit myself',
        },
        {
          arabic: 'لا أَحُولُ عنها وَلا أَزُولُ أَبَداً',
          transliteration: 'la ahulu `anhu wa la azulu abadan',
          translation: 'and from which I neither convert nor change.',
        },
        {
          arabic: 'اَللَّهُمَّ ٱجْعَلْنِي مِنْ أَنْصَارِهِ',
          transliteration: 'allahumma ij`alni min ansarihi',
          translation: 'O Allah, (please do) make me of his supporters,',
        },
        {
          arabic: 'وَأَعْوَانِهِ وَٱلذَّابِّينَ عَنْهُ',
          transliteration: 'wa a`wanihi waldhdhabbina `anhu',
          translation: 'sponsors, defenders,',
        },
        {
          arabic: 'وَٱلْمُسَارِعِينَ إِلَيْهِ فِي قَضَاءِ حَوَائِجِهِ',
          transliteration: "walmusari`ina ilayhi fi qada'i hawa'ijihi",
          translation: 'and those who hurry in carrying out his instructions,',
        },
        {
          arabic: 'وَٱلْمُمْتَثِلِينَ لأَوَامِرِهِ',
          transliteration: "walmumtathilina li'awamirihi",
          translation: 'those who comply with his orders,',
        },
        {
          arabic: 'وَٱلْمُحَامِينَ عَنْهُ',
          transliteration: 'walmuhamina `anhu',
          translation: 'those who uphold him,',
        },
        {
          arabic: 'وَٱلسَّابِقِينَ إِلَىٰ إِرَادَتِهِ',
          transliteration: 'walssabiqina ila iradatihi',
          translation: 'those who precede others to implementing his will,',
        },
        {
          arabic: 'وَٱلْمُسْتَشْهَدِينَ بَيْنَ يَدَيْهِ',
          transliteration: 'walmustashhadina bayna yadayhi',
          translation: 'and those who will be martyred before him.',
        },
        {
          arabic:
            'اَللَّهُمَّ إِنْ حَالَ بَيْنِي وَبَيْنَهُ ٱلْمَوْتُ ٱلَّذِي جَعَلْتَهُ عَلَىٰ عِبَادِكَ حَتْماً مَقْضِيّاً',
          transliteration:
            'allahumma in hala bayni wa baynahu almawtu alladhi ja`altahu `ala `ibadika hatman maqdiyyan',
          translation:
            'O Allah, if death that You have made inevitably and certainly incumbent upon Your servants stands between me and him,',
        },
        {
          arabic: 'فَأَخْرِجْنِي مِنْ قَبْرِي مُؤْتَزِراً كَفَنِي',
          transliteration: "fa'akhrijni min qabri mu'taziran kafani",
          translation:
            'then (please do) take me out of my grave using my shroud as dress,',
        },
        {
          arabic: 'شَاهِراً سَيْفِي',
          transliteration: 'sharihan sayfi',
          translation: 'unsheathing my sword,',
        },
        {
          arabic: 'مُجَرِّداً قَنَاتِي',
          transliteration: 'mujarridan qanati',
          translation: 'holding my lance in my hand,',
        },
        {
          arabic: 'مُلَبِّياً دَعْوَةَ ٱلدَّاعِي فِي ٱلْحَاضِرِ وَٱلْبَادِي',
          transliteration: 'mulabbiyan da`wata aldda`i filhadiri walbadi',
          translation:
            'and responding to the call of the Caller who shall announce (his advent) in urban areas and deserts.',
        },
        {
          arabic: 'اَللَّهُمَّ أَرِنِي ٱلطَّلْعَةَ ٱلرَّشِيدَةَ',
          transliteration: 'allahumma arini alttal`ata alrrashidata',
          translation: 'O Allah, (please do) show me his magnificent mien',
        },
        {
          arabic: 'وَٱلْغُرَّةَ ٱلْحَمِيدَةَ',
          transliteration: 'walghurrata alhamidata',
          translation: 'and his praiseworthy forehead,',
        },
        {
          arabic: 'وَٱكْحُلْ نَاظِرِي بِنَظْرَةٍ مِنِّي إِلَيْهِ',
          transliteration: 'wakhul naziri binazratin minni ilayhi',
          translation: 'delight my eyes by letting me have a look at him.',
        },
        {
          arabic: 'وَعَجِّلْ فَرَجَهُ',
          transliteration: 'wa `ajjil farajahu',
          translation: 'And (please) expedite his relief,',
        },
        {
          arabic: 'وَسَهِّلْ مَخْرَجَهُ',
          transliteration: 'wa sahhil makhrajahu',
          translation: 'make his reappearance easy,',
        },
        {
          arabic: 'وَأَوْسِعْ مَنْهَجَهُ',
          transliteration: 'wa awsi` manhajahu',
          translation: 'clear a spacious space for him,',
        },
        {
          arabic: 'وَٱسْلُكْ بِي مَحَجَّتَهُ',
          transliteration: 'wasluk bi muhajjatahu',
          translation: 'guide me to follow his course,',
        },
        {
          arabic: 'وَأَنْفِذْ أَمْرَهُ',
          transliteration: 'wa anfidh amrahu',
          translation: 'give success to his issues,',
        },
        {
          arabic: 'وَٱشْدُدْ أَزْرَهُ',
          transliteration: 'washdud azrahu',
          translation: 'and confirm his strength.',
        },
        {
          arabic: 'وَٱعْمُرِ ٱللَّهُمَّ بِهِ بِلادَكَ',
          transliteration: 'wa`mur allahumma bihi biladaka',
          translation: 'O Allah, construct Your lands through him',
        },
        {
          arabic: 'وَأَحْيِ بِهِ عِبَادَكَ',
          transliteration: 'wa ahyi bihi `ibadaka',
          translation: 'and refresh Your servants through him,',
        },
        {
          arabic: 'فَإِنَّكَ قُلْتَ وَقَوْلُكَ ٱلْحَقُّ:',
          transliteration: "fa'innaka qulta wa qawluka alhaqqu",
          translation: 'For You have said, and true are Your words:',
        },
        {
          arabic: '«ظَهَرَ ٱلْفَسَادُ فِي ٱلْبَرِّ وَٱلْبَحْرِ',
          transliteration: 'zahara alfasadu filbarri walbahri',
          translation: '“Corruption has appeared in the land and the sea',
        },
        {
          arabic: 'بِمَا كَسَبَتْ أَيْدِي ٱلنَّاسِ.»',
          transliteration: 'bima kasabat aydi alnnasi',
          translation: 'on account of what the hands of men have wrought.”',
        },
        {
          arabic: 'فَأَظْهِرِ ٱللَّهُمَّ لَنَا وَلِيَّكَ',
          transliteration: "fa'azhir allahumma lana waliyyaka",
          translation: 'So, O Allah, (please) show us Your vicegerent,',
        },
        {
          arabic: 'وَٱبْنَ بِنْتِ نَبِيِّكَ',
          transliteration: 'wabna binti nabiyyika',
          translation: 'the son of Your Prophet,',
        },
        {
          arabic: 'ٱلْمُسَمَّىٰ بِٱسْمِ رَسُولِكَ',
          transliteration: 'almusamma bismi rasulika',
          translation: 'and the namesake of Your Messenger,',
        },
        {
          arabic: 'صَلَّىٰ ٱللَّهُ عَلَيْهِ وَآلِهِ',
          transliteration: 'salla allahu `alayhi wa alihi',
          translation: 'peace be upon him and his Household,',
        },
        {
          arabic: 'حَتَّىٰ لا يَظْفَرَ بِشَيْءٍ مِنَ ٱلْبَاطِلِ إِلاَّ مَزَّقَهُ',
          transliteration: "hatta la yazfara bishay'in min albatili illa mazzaqahu",
          translation: 'so that he shall tear up any wrong item that he will face',
        },
        {
          arabic: 'وَيُحِقُّ ٱلْحَقَّ وَيُحَقِّقَهُ وَٱجْعَلْهُ',
          transliteration: 'wa yahiqqa alhaqqa wa yuhaqqiqahu waj`alhu',
          translation: 'and shall confirm and approve of the truth.',
        },
        {
          arabic: 'ٱللَّهُمَّ مَفْزَعاً لِمَظْلُومِ عِبَادِكَ',
          transliteration: 'allahumma mafza`an limazlumi `ibadika',
          translation:
            'O Allah, (please) make him the shelter to whom Your wronged servants shall resort,',
        },
        {
          arabic: 'وَنَاصِراً لِمَنْ لا يَجِدُ لَهُ نَاصِراً غَيْرَكَ',
          transliteration: 'wa nasiran liman la yajidu lahu nasiran ghayraka',
          translation: 'the supporter of those who cannot find any supporter save You,',
        },
        {
          arabic: 'وَمُجَدِّداً لِمَا عُطِّلَ مِنْ أَحْكَامِ كِتَابِكَ',
          transliteration: 'wa mujaddidan lima `uttila min ahkami kitabika',
          translation: 'the reviver of the laws of Your Book that have been suspended,',
        },
        {
          arabic: 'وَمُشَيِّداً لِمَا وَرَدَ مِنْ أَعْلامِ دِينِكَ وَسُنَنِ نَبِيِّكَ',
          transliteration:
            'wa mushayyidan lima warada min a`lami dinika wa sunani nabiyyika',
          translation:
            'and the constructor of all signs of Your religion and instructions of Your Messenger,',
        },
        {
          arabic: 'صَلَّىٰ ٱللَّهُ عَلَيْهِ وآلِهِ وَٱجْعَلْهُ',
          transliteration: 'salla allahu `alayhi wa alihi waj`alhu',
          translation: 'peace be upon him and his Household, that he will see.',
        },
        {
          arabic: 'ٱللَّهُمَّ مِمَّنْ حَصَّنْتَهُ مِنْ بَأُسِ ٱلْمُعْتَدِينَ',
          transliteration: "allahumma mimman hassantahu min ba'si almu`tadina",
          translation:
            'O Allah, (please) include him with those whom You protect from the domination of the aggressors.',
        },
        {
          arabic: 'اَللَّهُمَّ وَسُرَّ نَبِيَّكَ مُحَمَّداً',
          transliteration: 'allahumma wa surra nabiyyaka muhammadan',
          translation: 'O Allah, (please) delight Your Prophet Muhammad,',
        },
        {
          arabic: 'صَلَّىٰ ٱللَّهُ عَلَيْهِ وآلِهِ',
          transliteration: 'salla allahu `alayhi wa alihi',
          translation: 'peace be upon him and his Household,',
        },
        {
          arabic: 'بِرُؤْيَتِهِ وَمَنْ تَبِعَهُ عَلَىٰ دَعْوَتِهِ',
          transliteration: "biru'yatihi wa man tabi`ahu `ala da`watihi",
          translation:
            'as well as all those who followed him in his promulgation by making (us) see him,',
        },
        {
          arabic: 'وَٱرْحَمِ ٱسْتِكَانَتَنَا بَعْدَهُ',
          transliteration: 'warham istikanatana ba`dahu',
          translation: 'and (please) have mercy upon our humiliation after him.',
        },
        {
          arabic:
            'اَللَّهُمَّ ٱكْشِفْ هٰذِهِ ٱلْغُمَّةَ عَنْ هٰذِهِ ٱلأُمَّةِ بِحُضُورِهِ',
          transliteration:
            'allahumma ikshif hadhihi alghummata `an hadhihi al-ummati bihudurihi',
          translation:
            'O Allah, (please) relieve this community from the (current) grief through presenting him',
        },
        {
          arabic: 'وَعَجِّلْ لَنَا ظُهُورَهُ',
          transliteration: 'wa `ajjil lana zuhurahu',
          translation: 'and expedite his advent for us:',
        },
        {
          arabic: '«إِنَّهُمْ يَرَوْنَهُ بَعِيداً وَنَرَاهُ قَرِيباً.»',
          transliteration: 'innahum yarawnahu ba`idan wa narahu qariban',
          translation: '“Surely, they think it to be far off, and We see it nigh.”',
        },
        {
          arabic: 'بِرَحْمَتِكَ يَا أَرْحَمَ ٱلرَّاحِمِينَ',
          transliteration: 'birahmatika ya arhama alrrahimina',
          translation:
            '[do all that] In the name of Your mercy; O most merciful of all those who show mercy.',
        },
        {
          type: 'instruction',
          text: 'You may then slap your right thigh with your hand three times and, at each time, say the following:',
        },
        {
          arabic: 'الْعَجَلَ ٱلْعَجَلَ يَامَوْلايَ يَا صَاحِبَ ٱلزَّمَانِ',
          transliteration: 'al`ajala al`ajala ya mawlaya ya sahiba alzzaman',
          translation:
            '(We pray for Your) earliest advent, earliest advent, O Patron of the Age.',
        },
      ],
      audio: 'https://mp3.duas.org/dua_ahad_ali_fani.mp3',
      youtube: 'https://youtu.be/j--iIG3W4t4',
      reference: '',
      tags: [],
      meta: {
        featured: false,
        hasTiming: true,
        type: 'Supplication',
        collection: '',
        purpose: [],
        personalities: ['Imam Mahdi (atfs)'],
        timing: {
          days: [],
          times: ['Fajr'],
          events: [],
          dates: [],
        },
        locations: [],
        pilgrimage: [],
      },
    },
  ],
  meta: {
    featured: false,
    hasTiming: true,
    type: 'Supplication',
    collection: '',
    purpose: [],
    personalities: ['Imam Mahdi (atfs)'],
    timing: {
      days: [],
      times: ['Fajr'],
      events: [],
      dates: [],
    },
    locations: [],
    pilgrimage: [],
  },
} as const satisfies DuasOrgV2Data
