/* New to the faith (window.HTG_NEWFAITH): seven short steps through the heart of the Christian faith, for adults
   who are new to it. bible/newfaith.js shows them, one idea to a screen.
   Every quotation is the King James Version, word for word (partial verses are marked by the reference only); every
   reference and quotation was checked against the KJV text. Wording on what churches practice differently (baptism,
   the Lord's Supper) is deliberately broad: talk with a local pastor.
   A screen is one of:
     { h, p: [...] }                         words
     { h?, v: [[ref, label, text], ...], p } Scripture, then a few words about it
     { key: true, p }                        the step's key verse, then a few words
   then each step ends the same way: something to think about, a prayer in your own words, and Read it in the Bible. */
window.HTG_NEWFAITH = {
  steps: [
    {
      id: 'made',
      title: 'God made you, and He loves you',
      sub: 'Where the story begins: with God, and with you.',
      key: [
        'JHN 3:16',
        'John 3:16',
        'For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life.',
      ],
      read: ['PSA 139:1-18', 'Psalm 139:1–18'],
      screens: [
        {
          h: 'Welcome. Let’s start at the beginning.',
          p: [
            'Over seven short steps, a few minutes each, we’ll walk through the heart of the Christian faith. You don’t need any background, and no question is too simple.',
            'Each step has a little of the Bible, something to think about, and a prayer you can pray in your own words. Go at your own pace. You can stop anytime and pick up where you left off.',
          ],
        },
        {
          h: 'Before anything else, there was God.',
          p: [
            'The Bible opens with these words: “In the beginning God” (Genesis 1:1). No one made God. He made everything: the stars and the oceans, the cells in your body, the people you love.',
            'And He didn’t make the world and walk away. He wants to be known.',
          ],
        },
        {
          v: [
            [
              'GEN 1:27',
              'Genesis 1:27',
              'So God created man in his own image, in the image of God created he him; male and female created he them.',
            ],
          ],
          p: [
            'Of everything God made, only people are said to bear His image. You were made to know God, to reflect what He is like, and to be loved by Him.',
            'Your worth doesn’t come from what you do or what anyone says about you. It comes from Him.',
          ],
        },
        {
          v: [
            ['PSA 139:1', 'Psalm 139:1', 'O LORD, thou hast searched me, and known me.'],
            [
              'PSA 139:14',
              'Psalm 139:14',
              'I will praise thee; for I am fearfully and wonderfully made: marvellous are thy works; and that my soul knoweth right well.',
            ],
          ],
          p: [
            'David, a king of Israel, prayed these words about three thousand years ago. God knows you completely: the good, the hard, and the things you’ve never told anyone. None of it surprises Him.',
          ],
        },
        {
          key: true,
          p: [
            'This may be the best-known verse in the Bible. It tells us how much God loves the world: enough to give His Son, Jesus.',
            'Over the next steps we’ll see why He had to, and what it means for you.',
          ],
        },
      ],
      think: 'God knows you through and through, and still loves you. What would change if you really believed that?',
      pray: 'God, thank You for making me, and for knowing me. I want to know You too. Show me who You are as I read. Amen.',
    },
    {
      id: 'wrong',
      title: 'What went wrong',
      sub: 'Why we feel far from God, and why it matters.',
      key: [
        'ROM 6:23',
        'Romans 6:23',
        'For the wages of sin is death; but the gift of God is eternal life through Jesus Christ our Lord.',
      ],
      read: ['GEN 3:1-15', 'Genesis 3:1–15'],
      screens: [
        {
          h: 'We all feel it.',
          p: [
            'Look at the news, or into your own heart, and you can tell: the world isn’t the way it should be. We hurt people, and we get hurt. Even our best intentions fall short.',
            'The Bible has a word for the root of it: sin.',
          ],
        },
        {
          h: 'What sin is',
          p: [
            'Sin isn’t only the big, obvious wrongs. It is any way we turn from a holy God and go our own way: in what we do, say and think, and in the good we leave undone.',
            'It began with the first people, Adam and Eve, who chose their own way over God’s (Genesis 3). Ever since, every one of us has done the same.',
          ],
        },
        {
          v: [['ROM 3:23', 'Romans 3:23', 'For all have sinned, and come short of the glory of God;']],
          p: [
            '“All” means everyone: kind neighbors and churchgoers, presidents and prisoners, you and me. No one stands above anyone else here.',
          ],
        },
        {
          v: [
            [
              'ISA 59:2',
              'Isaiah 59:2',
              'But your iniquities have separated between you and your God, and your sins have hid his face from you, that he will not hear.',
            ],
          ],
          p: [
            '(“Iniquities” is an old word for wrongdoing.) Sin does more than break rules. It breaks a relationship. The distance many people feel from God has a cause, and it isn’t that God stopped caring.',
          ],
        },
        {
          key: true,
          p: [
            'Wages are what we earn. What sin earns is death: being cut off from God, who is life itself, and facing His just judgment, now and forever (Hebrews 9:27; John 3:36). God is holy, and He will not pretend sin doesn’t matter.',
            'But read the second half again. God offers what we could never earn: eternal life, as a gift, through Jesus. That “but” is where the good news begins.',
          ],
        },
      ],
      think:
        'Where do you see that “something is broken,” in the world or in your own life? You can be honest with God about it. He already knows, and He is kind.',
      pray: 'God, I know I haven’t lived the way You made me to. I’ve gone my own way. Thank You that You haven’t given up on me. Help me understand Your gift. Amen.',
    },
    {
      id: 'jesus',
      title: 'Jesus: who He is',
      sub: 'God the Son, who became one of us.',
      key: [
        'JHN 1:14',
        'John 1:14',
        'And the Word was made flesh, and dwelt among us, (and we beheld his glory, the glory as of the only begotten of the Father,) full of grace and truth.',
      ],
      read: ['JHN 1:1-18', 'John 1:1–18'],
      screens: [
        {
          h: 'It all centers on Jesus.',
          p: [
            'The Christian faith isn’t first a set of rules or a philosophy. It is about Someone: Jesus of Nazareth, who lived in Israel about two thousand years ago.',
            'Many people think of Him as a good teacher. The Bible says He is far more than that.',
          ],
        },
        {
          v: [
            ['JHN 1:1', 'John 1:1', 'In the beginning was the Word, and the Word was with God, and the Word was God.'],
          ],
          p: [
            'John calls Jesus “the Word”: God speaking to us, in person. Notice both things he says. The Word was with God, and the Word was God. Before Bethlehem, before creation itself, the Son was there.',
          ],
        },
        {
          v: [
            ['COL 1:15', 'Colossians 1:15', 'Who is the image of the invisible God, the firstborn of every creature:'],
            [
              'COL 1:16',
              'Colossians 1:16',
              'For by him were all things created, that are in heaven, and that are in earth, visible and invisible, whether they be thrones, or dominions, or principalities, or powers: all things were created by him, and for him:',
            ],
          ],
          p: [
            '“Firstborn” here means first in rank, the heir of everything, not that He was made: the very next words say all things were created by Him. In Jesus you see what the invisible God is like.',
          ],
        },
        {
          v: [
            [
              'PHP 2:6',
              'Philippians 2:6',
              'Who, being in the form of God, thought it not robbery to be equal with God:',
            ],
            [
              'PHP 2:7',
              'Philippians 2:7',
              'But made himself of no reputation, and took upon him the form of a servant, and was made in the likeness of men:',
            ],
            [
              'PHP 2:8',
              'Philippians 2:8',
              'And being found in fashion as a man, he humbled himself, and became obedient unto death, even the death of the cross.',
            ],
          ],
          p: [
            'The words “thought it not robbery to be equal with God” mean He was truly equal with God, and yet He didn’t hold on to His rights. He came down, all the way down, to serve us and to die for us.',
          ],
        },
        {
          h: 'Fully God and fully man',
          p: [
            'This is what Christians everywhere have believed from the start: Jesus is fully God and fully man, one individual (person). Not half and half, and not a man who became a god. He was born of Mary, grew tired and hungry, laughed and wept, and never sinned.',
            'So in Jesus, God came close enough to touch. He said, “he that hath seen me hath seen the Father” (John 14:9).',
          ],
        },
        {
          key: true,
          p: [
            'The eternal Son became one of us, and lived among us. Everything we need to know about God’s heart, we see in Him: “full of grace and truth.”',
          ],
        },
      ],
      think:
        'When you picture Jesus, who do you see? What difference does it make that in Jesus, God Himself came near?',
      pray: 'Jesus, I want to know who You really are. Thank You for coming close to us. Open my eyes as I read about You. Amen.',
    },
    {
      id: 'cross',
      title: 'The cross and the empty tomb',
      sub: 'What Jesus did for you.',
      key: [
        '1CO 15:3-4',
        '1 Corinthians 15:3–4',
        'For I delivered unto you first of all that which I also received, how that Christ died for our sins according to the scriptures; And that he was buried, and that he rose again the third day according to the scriptures:',
      ],
      read: ['LUK 24:1-12', 'Luke 24:1–12'],
      screens: [
        {
          h: 'Jesus came to rescue.',
          p: [
            'Jesus healed the sick, welcomed outsiders and taught about God’s kingdom. But He said His purpose was this: “to give his life a ransom for many” (Mark 10:45).',
            'A ransom is a price paid to set someone free.',
          ],
        },
        {
          v: [
            [
              'ISA 53:5',
              'Isaiah 53:5',
              'But he was wounded for our transgressions, he was bruised for our iniquities: the chastisement of our peace was upon him; and with his stripes we are healed.',
            ],
            [
              'ISA 53:6',
              'Isaiah 53:6',
              'All we like sheep have gone astray; we have turned every one to his own way; and the LORD hath laid on him the iniquity of us all.',
            ],
          ],
          p: [
            'These words were written some seven hundred years before Jesus was born, and they describe what happened to Him: someone wounded in our place. We went astray; God laid our sin on Him.',
          ],
        },
        {
          v: [
            [
              '1PE 3:18',
              '1 Peter 3:18',
              'For Christ also hath once suffered for sins, the just for the unjust, that he might bring us to God, being put to death in the flesh, but quickened by the Spirit:',
            ],
          ],
          p: [
            'Jesus died “the just for the unjust”: the One who had done nothing wrong, for those who had. On the cross, Jesus took the penalty for our sin, so that we could be brought back to God.',
          ],
        },
        {
          v: [
            [
              'LUK 24:5',
              'Luke 24:5',
              'And as they were afraid, and bowed down their faces to the earth, they said unto them, Why seek ye the living among the dead?',
            ],
            [
              'LUK 24:6',
              'Luke 24:6',
              'He is not here, but is risen: remember how he spake unto you when he was yet in Galilee,',
            ],
          ],
          p: [
            'On the third day after He was crucified and buried, women came to His tomb and found it empty. Angels told them He was alive. Over the weeks that followed, He was seen by His followers, once by more than five hundred people at the same time (1 Corinthians 15:6).',
          ],
        },
        {
          h: 'Why the empty tomb matters',
          p: [
            'If Jesus had stayed dead, He would be one more good man who died. But He rose. His death really did pay for sin, death itself has been beaten, and He is alive today.',
            'That means you aren’t only learning about Jesus. You can know Him.',
          ],
        },
        {
          key: true,
          p: [
            'This is the good news (the “gospel”) in a sentence, as the first Christians passed it on: Christ died for our sins, He was buried, and He rose again.',
          ],
        },
      ],
      think:
        'Isaiah says, “with his stripes we are healed.” What does it mean to you that Jesus took what you deserved?',
      pray: 'Jesus, thank You for dying for me, for my sins. Thank You that You rose again, and that You are alive. Amen.',
    },
    {
      id: 'grace',
      title: 'Grace alone, through faith, in Christ alone',
      sub: 'Salvation is a free gift, not a reward.',
      key: [
        'EPH 2:8-9',
        'Ephesians 2:8–9',
        'For by grace are ye saved through faith; and that not of yourselves: it is the gift of God: Not of works, lest any man should boast.',
      ],
      read: ['EPH 2:1-10', 'Ephesians 2:1–10'],
      screens: [
        {
          h: 'The best news there is',
          p: [
            'So how is a person made right with God? Most people guess it works like a scale: if my good outweighs my bad, God will accept me.',
            'The Bible says something completely different, and far better.',
          ],
        },
        {
          key: true,
          p: [
            'Grace means kindness we don’t deserve. Being saved isn’t a reward for being good enough; it is God’s free gift. We receive it through faith: by trusting Jesus.',
            'No one in heaven will ever say, “I earned this.”',
          ],
        },
        {
          h: 'Not by our goodness, but by His mercy',
          v: [
            [
              'TIT 3:5',
              'Titus 3:5',
              'Not by works of righteousness which we have done, but according to his mercy he saved us',
            ],
            [
              'ROM 5:8',
              'Romans 5:8',
              'But God commendeth his love toward us, in that, while we were yet sinners, Christ died for us.',
            ],
          ],
          p: [
            'God didn’t wait for us to clean up first. He loved us “while we were yet sinners.” Good works matter, and they follow a changed life, but they are the fruit of being saved, never the price of it.',
          ],
        },
        {
          h: 'In Christ alone',
          v: [
            [
              'JHN 14:6',
              'John 14:6',
              'Jesus saith unto him, I am the way, the truth, and the life: no man cometh unto the Father, but by me.',
            ],
            [
              'ACT 4:12',
              'Acts 4:12',
              'Neither is there salvation in any other: for there is none other name under heaven given among men, whereby we must be saved.',
            ],
          ],
          p: [
            'Jesus isn’t one good option among many. He alone died for our sins and rose again, so He is the way back to the Father. And the door is open to everyone, whoever you are and whatever you have done.',
          ],
        },
        {
          h: 'How do I receive it?',
          v: [
            ['ACT 3:19', 'Acts 3:19', 'Repent ye therefore, and be converted, that your sins may be blotted out'],
            [
              'ROM 10:9',
              'Romans 10:9',
              'That if thou shalt confess with thy mouth the Lord Jesus, and shalt believe in thine heart that God hath raised him from the dead, thou shalt be saved.',
            ],
          ],
          p: [
            'To repent is to turn: away from sin and your own way, and toward God. To believe is to trust Jesus: that He died for you and rose again, and that He is Lord. Turning and trusting go together.',
          ],
        },
        {
          v: [
            [
              'ROM 5:1',
              'Romans 5:1',
              'Therefore being justified by faith, we have peace with God through our Lord Jesus Christ:',
            ],
          ],
          p: [
            '“Justified” means made right with God. When you trust Jesus, God forgives you and welcomes you as His own child (John 1:12). That peace rests on what Jesus has done, not on how you feel on a given day.',
          ],
        },
      ],
      think:
        'Have you been trying to earn God’s love, or to make up for something? What would it be like to simply receive it as a gift?',
      prayLead:
        'There are no magic words. God looks at your heart. If you are ready to trust Jesus, you can tell Him so, right now, in your own words. If it helps, you could pray something like this:',
      pray: 'God, I know I have sinned, and I can’t make myself right with You. Thank You for loving me anyway. I believe that Jesus is Your Son, that He died for my sins and rose from the dead. I turn from my sin, and I trust Jesus to save me. Jesus, be my Lord. Thank You for the gift of Your grace. Help me follow You. Amen.',
      prayAfter: 'Not ready yet? That’s all right. Keep going. God is patient, and He is glad you are looking.',
    },
    {
      id: 'trinity',
      title: 'One God: Father, Son and Holy Spirit',
      sub: 'Who God is, and how He lives in you.',
      key: [
        '2CO 13:14',
        '2 Corinthians 13:14',
        'The grace of the Lord Jesus Christ, and the love of God, and the communion of the Holy Ghost, be with you all. Amen.',
      ],
      read: ['JHN 14:15-27', 'John 14:15–27'],
      screens: [
        {
          h: 'There is one God.',
          p: [
            'Christians, like the Jewish people before them, believe there is only one God. Moses put it this way: “Hear, O Israel: The LORD our God is one LORD” (Deuteronomy 6:4).',
            'And yet, as you’ve been reading, the Bible speaks of the Father as God, of Jesus the Son as God, and of the Holy Spirit as God.',
          ],
        },
        {
          v: [
            [
              'MAT 28:19',
              'Matthew 28:19',
              'Go ye therefore, and teach all nations, baptizing them in the name of the Father, and of the Son, and of the Holy Ghost:',
            ],
          ],
          p: [
            'Notice: “in the name”, one name, of the Father, the Son and the Holy Spirit. (“Ghost” is an older English word for spirit.)',
          ],
        },
        {
          h: 'One God, three individuals (persons)',
          p: [
            'Christians call this the Trinity. The word isn’t in the Bible, but it sums up what the Bible teaches, and churches everywhere have confessed it since the early centuries, in words like the Nicene Creed.',
            'The Father is God, the Son is God, and the Holy Spirit is God. The Father is not the Son, the Son is not the Spirit, and the Spirit is not the Father. Not three gods, and not one individual wearing three masks: one God, eternally existing as three individuals (persons), who has always lived in love as Father, Son and Holy Spirit.',
          ],
          note: 'Why “individual”? In everyday English (the first sense in Merriam-Webster), a person is a human being. The Father is Spirit (John 4:24), not a human. The Son, Jesus, is fully God and, since His birth, also fully man; He rose bodily and lives forever in His glorified body (John 1:1, 14; Philippians 3:21). The Holy Spirit is Spirit, not a human (John 14:16–17). Each is a distinct individual, yet they are not three gods: they are one God (Deuteronomy 6:4; Matthew 28:19).',
        },
        {
          h: 'Bigger than our pictures',
          p: [
            'People sometimes compare the Trinity to water, ice and steam, or to the three parts of an egg. Those pictures fall short: the first makes God one individual changing forms, the second makes each of the three only a part of God.',
            'It’s all right if this stretches your mind. We should expect God to be greater than we can fully grasp. We can still know Him truly, because He has shown us who He is.',
          ],
        },
        {
          h: 'The Holy Spirit, with you',
          v: [
            [
              'JHN 14:16',
              'John 14:16',
              'And I will pray the Father, and he shall give you another Comforter, that he may abide with you for ever;',
            ],
            [
              'JHN 14:26',
              'John 14:26',
              'But the Comforter, which is the Holy Ghost, whom the Father will send in my name, he shall teach you all things, and bring all things to your remembrance, whatsoever I have said unto you.',
            ],
          ],
          p: [
            'The Holy Spirit is God, a distinct individual (not a “person”: Merriam-Webster gives the first meaning of person as “human, individual,” and the Spirit is not a human), not a force or a feeling. Jesus speaks of Him as a Comforter who teaches and reminds. And He said of the Spirit, “he dwelleth with you, and shall be in you” (John 14:17).',
          ],
        },
        {
          v: [
            [
              'ROM 8:15',
              'Romans 8:15',
              'For ye have not received the spirit of bondage again to fear; but ye have received the Spirit of adoption, whereby we cry, Abba, Father.',
            ],
          ],
          p: [
            'Everyone who trusts Jesus receives the Holy Spirit, who lives in them and assures them they belong to God. “Abba” is a warm, family word for father. You can come to God like that.',
          ],
        },
        {
          v: [
            [
              'GAL 5:22',
              'Galatians 5:22',
              'But the fruit of the Spirit is love, joy, peace, longsuffering, gentleness, goodness, faith,',
            ],
            ['GAL 5:23', 'Galatians 5:23', 'Meekness, temperance: against such there is no law.'],
          ],
          p: [
            'Over time, the Spirit grows a new kind of life in you, like fruit on a tree: love, joy, peace, patience (“longsuffering”), and more. Not by trying harder on your own, but as you walk with Him day by day.',
            'The Spirit also gives gifts to God’s people to build up the church: serving, teaching and encouraging, and gifts such as prophecy, tongues, healing and miracles (1 Corinthians 12:4–11). He still gives them today, and we do not limit what God can do. Every gift is to be used in love and tested by Scripture (1 Corinthians 13:1–2; 1 Thessalonians 5:19–21).',
          ],
        },
        {
          key: true,
          p: [
            'An old blessing that names all three: the grace of Jesus, the love of the Father, and the fellowship (“communion”) of the Holy Spirit. For you, today.',
          ],
        },
      ],
      think:
        'What do you most need today: the grace of Jesus, the love of the Father, or the comfort of the Holy Spirit? Tell God about it.',
      pray: 'Father, thank You for loving me. Jesus, thank You for Your grace. Holy Spirit, thank You for being with me. Help me know You more. Amen.',
    },
    {
      id: 'walk',
      title: 'Walking with Jesus',
      sub: 'The everyday life of following Him.',
      key: [
        'JHN 15:5',
        'John 15:5',
        'I am the vine, ye are the branches: He that abideth in me, and I in him, the same bringeth forth much fruit: for without me ye can do nothing.',
      ],
      read: ['ACT 2:41-47', 'Acts 2:41–47'],
      screens: [
        {
          h: 'A new life, one day at a time',
          p: [
            'Following Jesus isn’t a single moment you leave behind. It is a walk with Him, every day, for the rest of your life.',
            'Here are the simple things that help you grow. No one does them perfectly. Start small.',
          ],
        },
        {
          h: 'Read the Bible',
          v: [['PSA 119:105', 'Psalm 119:105', 'Thy word is a lamp unto my feet, and a light unto my path.']],
          p: [
            'The Bible is God’s own Word: “All scripture is given by inspiration of God” (2 Timothy 3:16), true and trustworthy in all it says. It is how God speaks to us. Read a little every day. A good place to begin is the Gospel of John: one chapter a day takes three weeks.',
          ],
        },
        {
          h: 'Pray',
          v: [
            [
              'PHP 4:6',
              'Philippians 4:6',
              'Be careful for nothing; but in every thing by prayer and supplication with thanksgiving let your requests be made known unto God.',
            ],
          ],
          p: [
            '“Be careful for nothing” means don’t be anxious about anything. Talk with God about everything: thank Him, tell Him what you need, and ask Him to help others. Short, honest prayers are welcome.',
          ],
        },
        {
          h: 'When you stumble',
          v: [
            [
              '1JN 1:9',
              '1 John 1:9',
              'If we confess our sins, he is faithful and just to forgive us our sins, and to cleanse us from all unrighteousness.',
            ],
          ],
          p: [
            'Christians aren’t perfect people; they are forgiven people. When you sin, don’t hide from God. Come straight back to Him. He is faithful to forgive.',
          ],
        },
        {
          h: 'A church family',
          v: [
            [
              'ACT 2:42',
              'Acts 2:42',
              'And they continued stedfastly in the apostles’ doctrine and fellowship, and in breaking of bread, and in prayers.',
            ],
          ],
          p: [
            'No one is meant to follow Jesus alone. The first Christians met to learn, to pray, to share meals and to care for each other. Find a local church that teaches the Bible and worships Jesus as Lord, and keep showing up.',
          ],
        },
        {
          h: 'Baptism and the Lord’s Supper',
          v: [
            [
              'ROM 6:4',
              'Romans 6:4',
              'Therefore we are buried with him by baptism into death: that like as Christ was raised up from the dead by the glory of the Father, even so we also should walk in newness of life.',
            ],
            [
              '1CO 11:26',
              '1 Corinthians 11:26',
              'For as often as ye eat this bread, and drink this cup, ye do shew the Lord’s death till he come.',
            ],
          ],
          p: [
            'Jesus gave His followers two practices. Baptism is a first step of obedience for those who have trusted Him: a public sign that they belong to Jesus, joined to Him in His death and in His new life. The Lord’s Supper (also called Communion) remembers His death until He comes again.',
            'Churches practice these in different ways. Talk with a pastor at a local church about being baptized, and follow what your church teaches.',
          ],
        },
        {
          h: 'Love others',
          v: [
            [
              'JHN 13:34',
              'John 13:34',
              'A new commandment I give unto you, That ye love one another; as I have loved you, that ye also love one another.',
            ],
            [
              'JHN 13:35',
              'John 13:35',
              'By this shall all men know that ye are my disciples, if ye have love one to another.',
            ],
          ],
          p: [
            'The mark of a follower of Jesus is love: patient, forgiving, practical love, for your church family and for people who aren’t like you at all.',
          ],
        },
        {
          key: true,
          p: [
            'Jesus is the vine, and we are the branches. Stay close to Him, and He will grow good things in your life. You don’t have to do this in your own strength.',
          ],
        },
      ],
      think:
        'Which would you like to start with this week: reading, prayer, finding a church, or loving someone near you?',
      pray: 'Jesus, I want to walk with You. Teach me through Your Word, help me pray, lead me to a church family, and fill me with Your love for others. Amen.',
    },
  ],
  // the end: a gentle question, and what follows each answer
  end: {
    yes: {
      h: 'Welcome to the family of God',
      v: [
        [
          'JHN 1:12',
          'John 1:12',
          'But as many as received him, to them gave he power to become the sons of God, even to them that believe on his name:',
        ],
        [
          '2CO 5:17',
          '2 Corinthians 5:17',
          'Therefore if any man be in Christ, he is a new creature: old things are passed away; behold, all things are become new.',
        ],
      ],
      p: [
        'Jesus said there is joy in heaven over one sinner who repents (Luke 15:7, 10). Today, that joy is over you.',
        'Your new life has begun. Here are good next steps.',
      ],
    },
    think: {
      h: 'Take your time',
      v: [
        [
          'MAT 11:28',
          'Matthew 11:28',
          'Come unto me, all ye that labour and are heavy laden, and I will give you rest.',
        ],
        [
          'JER 29:13',
          'Jeremiah 29:13',
          'And ye shall seek me, and find me, when ye shall search for me with all your heart.',
        ],
      ],
      p: [
        'This is the most important question there is, and it’s good to think it through. God isn’t in a hurry, and He doesn’t push. Keep reading, keep asking, and talk with Him honestly, even about your doubts.',
      ],
    },
    ask: {
      h: 'Questions are welcome',
      p: [
        'Honest questions are part of faith, not the opposite of it. Thomas, one of Jesus’ closest friends, had his doubts too, and Jesus met him in them (John 20:24–29).',
        'Ask someone you trust, a local pastor, or the Discussion, where people talk through questions about the Bible and the faith.',
      ],
    },
  },
};
