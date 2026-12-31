/* TeachMate — official strand / sub-strand lists
   Source: National Council for Curriculum and Assessment (NaCCA), Ministry of
   Education, Republic of Ghana. Strand and sub-strand names are copied from the
   published curricula — nothing here is invented.

   JHS (Basic 7–9), Common Core Programme, September 2020:
      - Mathematics, English Language, Science, Computing
      - Religious and Moral Education, Career Technology
      - Creative Arts and Design, Ghanaian Language
      - Social Studies (revised edition), French
      - Physical Education and Health

   Basic 1–6, Standards-Based Curriculum, 2019:
      - Lower Primary (B1–B3): Mathematics, English Language, Science,
        Our World Our People, Creative Arts, Ghanaian Language, History,
        Religious and Moral Education, Physical Education
      - Upper Primary (B4–B6): the same plus Computing
     Sub-strand wording covers the whole phase (B1–B3 or B4–B6), so a class may
     show a sub-strand taught in a neighbouring year of the same phase.

   KG and SHS are not listed yet. Anything not listed stays free text, and every
   picker has a "type my own" mode, so a teacher is never blocked. */
(function () {
  'use strict';

  const TM = window.TM = window.TM || {};

  const st = (name, subs) => ({ name: name, subs: subs });

  /* ---------------- Ghana — JHS (Basic 7–9, CCP) ---------------- */
  const GH_JHS = {
    'Mathematics': [
      st('Number', [
        'Number and Numeration Systems',
        'Number Operations',
        'Fractions, Decimals and Percentages',
        'Ratios and Proportion'
      ]),
      st('Algebra', [
        'Patterns and Relations',
        'Algebraic Expressions',
        'Variables and Equations'
      ]),
      st('Geometry and Measurement', [
        'Shape and Space',
        'Measurement',
        'Position and Transformation'
      ]),
      st('Handling Data', [
        'Data',
        'Chance or Probability'
      ])
    ],

    'English Language': [
      st('Oral Language (Listening and Speaking)', [
        'Conversation / Everyday Discourse',
        'Listening Comprehension',
        'English Sounds'
      ]),
      st('Reading', [
        'Comprehension',
        'Summarising'
      ]),
      st('Grammar Usage', [
        'Grammar',
        'Punctuation and Capitalisation',
        'Vocabulary'
      ]),
      st('Writing', [
        'Production and Distribution of Writing',
        'Text Types and Purposes',
        'Building and Presenting Knowledge'
      ]),
      st('Literature', [
        'Narrative, Drama and Poetry'
      ])
    ],

    'Integrated Science': [
      st('Diversity of Matter', [
        'Materials',
        'Living Cells'
      ]),
      st('Cycles', [
        'Earth Science',
        'Life Cycle of Organisms',
        'Crop Production',
        'Animal Production'
      ]),
      st('Systems', [
        'The Human Body System',
        'The Solar System',
        'Ecosystem',
        'Farming Systems'
      ]),
      st('Forces and Energy', [
        'Energy',
        'Electricity and Electronics',
        'Conversion and Conservation of Energy',
        'Force and Motion',
        'Agricultural Tools'
      ]),
      st('Humans and the Environment', [
        'Waste Management',
        'Human Health',
        'Science and Industry',
        'Climate Change and Green Economy',
        'Understanding the Environment'
      ])
    ],

    'Computing': [
      st('Introduction to Computing', [
        'Components of Computers and Computer Systems',
        'Technology in the Community',
        'Health and Safety in the Use of ICT Tools'
      ]),
      st('Productivity Software', [
        'Introduction to Word Processing',
        'Introduction to Presentation Software',
        'Introduction to Electronic Spreadsheet',
        'Introduction to Desktop Publishing'
      ]),
      st('Communication Networks', [
        'Computer Networks',
        'Internet and Social Media',
        'Information Security',
        'Web Technologies'
      ]),
      st('Computational Thinking', [
        'Introduction to Programming',
        'Algorithm',
        'Robotics',
        'Artificial Intelligence'
      ])
    ],

    'Religious and Moral Education': [
      st('God, His Creation and Attributes', [
        'God, His Nature and Attributes',
        'The Creation Stories of the Three Major Religions in Ghana',
        "The Purpose and Usefulness of God's Creation",
        'The Environment'
      ]),
      st('Religious Practices', [
        'Worship',
        'Religious Songs and Recitations',
        'Rites of Passage',
        'Religious Festivals'
      ]),
      st('The Family and the Community', [
        'Family Systems',
        'Authority and Obedience',
        'Religion and Social Cohesion'
      ]),
      st('Religious Leaders and Personalities', [
        'Religious Leaders',
        'Prophets and Caliphs',
        'Women in Religion and Leadership Positions'
      ]),
      st('Ethics and Moral Life', [
        'Manners and Decency',
        'Substance Abuse',
        'Moral Teachings in the Three Major Religions in Ghana',
        'Reward, Punishment and Repentance'
      ]),
      st('Religion and Economic Life', [
        'Work, Entrepreneurship and Social Security',
        'Money'
      ])
    ],

    'Career Technology': [
      st('Personal Hygiene and Food Hygiene', [
        'Personal Hygiene and Food Hygiene',
        'Personal, Workshop and Food Laboratory Safety',
        'Environmental Health'
      ]),
      st('Materials for Production', [
        'Compliant Materials',
        'Resistant Materials',
        'Smart and Modern Materials',
        'Food Commodities (Animal and Plant Sources)'
      ]),
      st('Tools, Equipment and Processes', [
        'Measuring and Marking Out',
        'Cutting / Shaping',
        'Joining and Assembling',
        'Kitchen Essentials',
        'Finishes and Finishing'
      ]),
      st('Technology', [
        'Simple Structures and Mechanisms',
        'Electric and Electronic Systems'
      ]),
      st('Designing and Making of Artefacts / Products', [
        'Communicating Designs',
        'Designing',
        'Planning for Making Artefacts / Products',
        'Making Artefacts from Compliant, Resistant Materials and Food Ingredients'
      ]),
      st('Entrepreneurial Skills', [
        'Career Pathways and Career Opportunities',
        'Establishing and Managing a Small Business Enterprise'
      ])
    ],

    'Creative Arts and Design': [
      st('Design', [
        'Design in Nature and the Manmade Environment',
        'Drawing, Shading, Colouring and Modelling for Design',
        'Creativity, Innovation and the Design Process'
      ]),
      st('Creative Arts', [
        'Media and Techniques',
        'Creative and Aesthetic Expression',
        'Connections in Local and Global Cultures'
      ])
    ],

    'Ghanaian Language': [
      st('Customs and Institutions', [
        'Rites of Passage',
        'Naming Systems',
        'The Clan System',
        'Chieftaincy'
      ]),
      st('Listening and Speaking', [
        'Conversation / Everyday Discourse',
        'Listening Comprehension',
        'Speech Sounds',
        'Tone',
        'Presentation — Everyday Experience'
      ]),
      st('Reading', [
        'Reading'
      ]),
      st('Language and Usage', [
        'Sentences — Simple, Compound and Complex',
        'Integrating Grammar in Written Language',
        'Vocabulary, Spelling and Punctuation'
      ]),
      st('Composition Writing', [
        'Structure and Organise Ideas in Composition Writing'
      ]),
      st('Literature', [
        'Folktales, Songs, Prose, Drama and Poetry'
      ])
    ],

    'Social Studies': [
      st('Identity, Significance and Purpose', [
        'The People of Ghana',
        'The Individual and Community Development',
        'Socio-Cultural Practices in Ghana',
        'Conflict, Peace and Security'
      ]),
      st('Ethics and Human Development', [
        'Indigenous Knowledge Systems',
        'Socialisation',
        'Population and National Development'
      ]),
      st('Law and Order in the Ghanaian Society', [
        'Political Institutions and Structures in Ghana',
        'Citizenship and Human Rights',
        'Conflict, Peace and Security'
      ]),
      st('Production, Exchange and Creativity', [
        'Promoting Economic Activities in Ghana',
        'Consumer Rights, Protection and Responsibilities',
        'The Citizen and Investment'
      ]),
      st('Nationalism and Nationhood', [
        'European Encounter and the Slave Trade',
        'Colonialism and Nationalism',
        'The Republics and Military Rule'
      ]),
      st('Environment and Sustainability', [
        'Environmental Issues',
        'Resources in Ghana',
        'Mapping Skills'
      ])
    ],

    'Physical Education': [
      st('Health Education', [
        'Nutrition and Physical Activity',
        'Disease Prevention and Management',
        'First Aid, Injury Prevention and Management'
      ]),
      st('Physical Activity Education', [
        'Traditional Rhythmic Gymnastics, Games and Dance',
        'Physical Fitness',
        'Organised Sports and Physical Activity Participation'
      ])
    ],

    'French': [
      st('Faire connaissance', [
        'Saluer et prendre congé',
        'Se présenter et présenter quelqu\u2019un',
        'Exprimer ses goûts et ses préférences',
        'Décrire quelqu\u2019un',
        'Parler de sa famille et les liens familiaux',
        'Parler des professions et des métiers',
        'Entrer en contact par téléphone',
        'Inviter et accepter ou refuser une invitation'
      ]),
      st('L\u2019environnement', [
        'Parler de son lieu d\u2019habitation',
        'Parler de son école',
        'Comprendre et s\u2019exprimer sur les plats',
        'Parler de l\u2019hygiène et de la santé',
        'Parler de son pays',
        'Parler du temps qu\u2019il fait',
        'Parler de la protection de l\u2019environnement'
      ]),
      st('La localisation, les horaires et les déplacements', [
        'Situer les objets, les personnes et les lieux dans l\u2019espace',
        'Demander et indiquer l\u2019itinéraire',
        'Demander et donner l\u2019heure',
        'Parler de son agenda',
        'Parler des moyens de transport et des horaires'
      ]),
      st('Les achats', [
        'Compter et faire des calculs',
        'Parler de la quantité et la qualité des choses',
        'Faire des courses',
        'Faire une réservation',
        'Passer une commande'
      ]),
      st('Les sentiments et les opinions', [
        'Donner et réagir à des ordres et des interdictions',
        'Demander, donner ou refuser la permission',
        'Exprimer ses sentiments et les justifier',
        'Donner des conseils et des avertissements',
        'Exprimer son opinion et la justifier'
      ]),
      st('Les loisirs', [
        'Parler de l\u2019habillement et de la mode',
        'Parler des sports',
        'Parler des passe-temps',
        'Parler du tourisme'
      ]),
      st('Les projets d\u2019avenir', [
        'Situer un événement dans le futur',
        'Exprimer les souhaits'
      ]),
      st('Les habitudes et les faits du passé', [
        'Parler des événements du passé',
        'Rapporter un fait',
        'Parler du monde d\u2019hier et celui d\u2019aujourd\u2019hui'
      ]),
      st('Les moyens de communication', [
        'Parler de la presse',
        'Parler de l\u2019informatique'
      ])
    ]
  };

  /* ---- Ghana Basic 1–3 (Lower Primary) ---- */
  const GH_LOWER = {
    'Creative Arts': [
      st('Visual Arts', [
        'Thinking and Exploring Ideas',
        'Planning, Making and Composing',
        'Displaying and Sharing',
        'Appreciating and Appraising'
      ]),
      st('Performing Arts', [
        'Thinking and Exploring Ideas',
        'Planning, Making and Composing',
        'Displaying and Sharing',
        'Appreciating and Appraising'
      ])
    ],
    'English Language': [
      st('Oral Language', [
        'Songs',
        'Rhymes',
        'Story Telling',
        'Dramatisation and Role-Play',
        'Conversation: Talking about Oneself, Family, People, Places, Greetings, Customs, Events, Social and Cultural Values',
        'Listening Comprehension',
        'Asking and Answering Questions',
        'Giving and Responding to Commands, Instructions and Making Requests',
        'Presentation',
        'Giving and Responding to Commands, Instructions, Directions and Making Requests'
      ]),
      st('Reading', [
        'Pre-Reading Activities',
        'Phonics',
        'Word Families, Rhyming Endings and Common Digraphs',
        'Vocabulary',
        'Comprehension',
        'Fluency',
        'Diphthongs',
        'Blends and Consonant Clusters'
      ]),
      st('Writing', [
        'Pre-Writing',
        'Penmanship/Handwriting',
        'Writing Letters – Small and Capital',
        'Labelling Items',
        'Writing Simple Words and Sentences',
        'Controlled Writing',
        'Descriptive Writing',
        'Guided Composition',
        'Narrative Writing',
        'Writing as a Process',
        'Argumentative/Persuasive Writing',
        'Informative/Academic Writing'
      ]),
      st('Using Writing Conventions/Grammar Usage', [
        'Using Capitalisation',
        'Using Action Words',
        'Using Qualifying Words – Adjectives',
        'Using Simple Prepositions',
        'Spelling',
        'Using Punctuation',
        'Using Adjectives',
        'Using Simple and Compound Sentences',
        'Using Qualifying Words – Adverbs'
      ]),
      st('Extensive Reading', [
        'Building the Love and Culture of Reading'
      ])
    ],
    'Ghanaian Language': [
      st('Oral Language (Listening and Speaking)', [
        'Songs',
        'Rhymes',
        'Poems',
        'Listening and Story Telling',
        'Dramatisation and Role Play',
        'Conversation',
        'Talking about Oneself, Family, People and Places',
        'Listening Comprehension',
        'Asking and Answering Questions',
        'Giving and Following Commands/Instructions',
        'Presentation'
      ]),
      st('Reading', [
        'Pre-Reading Activities',
        'Print Concept',
        'Phonological and Phonemic Awareness',
        'Phonics: Letter and Sound Knowledge',
        'Phonics (Blend and Connect Sounds)',
        'Vocabulary',
        'Vocabulary (Sight and Content Vocabulary)',
        'Comprehension',
        'Silent Reading',
        'Fluency'
      ]),
      st('Writing', [
        'Penmanship/Handwriting',
        'Writing Letters – Small and Capital',
        'Writing Simple Words and Names of People and Places (Proper Nouns)',
        'Labelling Items in the Environment and Classroom',
        'Copying and Writing Simple Sentences with Correct Spacing'
      ]),
      st('Writing Conventions/Usage', [
        'Integrating Grammar in Written Language (Capitalisation)',
        'Integrating Grammar in Written Language (Punctuation)',
        'Integrating Grammar in Written Language (Use of Action Words)',
        'Integrating Grammar in Written Language (Use of Qualifying Words)',
        'Integrating Grammar in Written Language (Use of Postpositions)',
        'Integrating Grammar in Written Language (Use of Simple and Compound Sentences)',
        'Integrating Grammar in Written Language (Spelling)'
      ]),
      st('Extensive Reading', [
        'Building the Love and Culture of Reading',
        'Read Aloud with Children',
        'Reading Texts, Poems, Narratives and Short Stories and Responding to Them'
      ])
    ],
    'History': [
      st('History as a Subject', [
        'Why and How We Study History',
        'Community History'
      ]),
      st('My Country Ghana', [
        'How Ghana Got Its Name',
        'Some Selected Individuals',
        'Arrival of Europeans',
        'The People of Ghana',
        'Major Historical Locations',
        'Inter-Group Relations'
      ]),
      st('Independent Ghana', [
        'The Republics'
      ]),
      st('Europeans in Ghana', [
        'International Trade Including Slave Trade',
        'Arrival of Europeans'
      ])
    ],
    'Mathematics': [
      st('Number', [
        'Counting, Representation, Cardinality & Ordinality',
        'Number Operations',
        'Fractions',
        'Money'
      ]),
      st('Algebra', [
        'Patterns and Relationships'
      ]),
      st('Geometry and Measurement', [
        '2D and 3D Shapes',
        'Position/Transformation',
        'Measurement – Length, Mass, Capacity and Time'
      ]),
      st('Data', [
        'Data Collection, Organisation, Presentation, Interpretation and Analysis'
      ])
    ],
    'Our World Our People': [
      st('All About Us', [
        'Nature of God',
        'Myself',
        'My Family and the Community',
        'Home and School'
      ]),
      st('All Around Us', [
        'The Environment and the Weather',
        'Plants and Animals',
        'Map Making and Land Marks',
        'Population and Settlement'
      ]),
      st('Our Beliefs and Values', [
        'Worship',
        'Festivals',
        'Basic Human Rights',
        'Being a Leader'
      ]),
      st('Our Nation Ghana', [
        'Being a Citizen',
        'Authority and Power',
        'Responsible Use of Resources',
        'Farming in Ghana'
      ]),
      st('My Global Community', [
        'Our Neighbouring Countries',
        'Introduction to Computing',
        'Sources of Information',
        'Technology in Communication'
      ])
    ],
    'Physical Education': [
      st('Motor Skills and Movement Patterns', [
        'Locomotor Movements',
        'Manipulative Skills',
        'Rhythmic Skills'
      ]),
      st('Movement Concepts, Principles and Strategies', [
        'Space Awareness',
        'Dynamics',
        'Relationships',
        'Body Management',
        'Strategies'
      ]),
      st('Physical Fitness', [
        'Aerobic Capacity',
        'Strength',
        'Endurance',
        'Flexibility',
        'Body Composition'
      ]),
      st('Physical Fitness Concepts, Principles and Strategies', [
        'Fitness Programmes',
        'Healthy Diet',
        'Safety and Injury',
        'Substances'
      ]),
      st('Values and Psycho-Social Concepts, Principles and Strategies', [
        'Self-Responsibility',
        'Social Interaction',
        'Group Dynamics',
        'Critical Thinking'
      ])
    ],
    'Religious and Moral Education': [
      st('God, His Creation and Attributes', [
        'God the Creator',
        'The Environment',
        'The Purpose of God\'s Creation'
      ]),
      st('Religious Practices and their Moral Implications', [
        'Religious Worship in the Three Major Religions in Ghana',
        'Festivals in the Three Major Religions'
      ]),
      st('Religious Leaders', [
        'Birth of the Leaders of the Three Major Religions in Ghana',
        'Early Life of the Leaders of the Three Major Religions',
        'The Youthful Life of the Leaders of the Three Major Religions'
      ]),
      st('The Family and Community', [
        'Roles and Relationships',
        'Personal Safety in the Community'
      ])
    ],
    'Science': [
      st('Diversity of Matter', [
        'Living and Non-Living Things',
        'Materials'
      ]),
      st('Cycles', [
        'Earth Science',
        'Life Cycles of Organisms'
      ]),
      st('Systems', [
        'The Human Body Systems',
        'Ecosystem',
        'The Solar System'
      ]),
      st('Forces and Energy', [
        'Sources and Forms of Energy',
        'Electricity and Electronics',
        'Forces and Movement'
      ]),
      st('Humans and the Environment', [
        'Personal Hygiene and Sanitation',
        'Diseases',
        'Science and Industry',
        'Climate Change'
      ])
    ]
  };

  /* ---- Ghana Basic 4–6 (Upper Primary) ---- */
  const GH_UPPER = {
    'Computing': [
      st('Introduction to Computing', [
        'Generation of Computers and Parts of a Computer and Other Gadgets',
        'Introduction to MS-Windows Interface',
        'Data, Sources and Usage',
        'Technology in the Community (Communication)',
        'Technology in the Community'
      ]),
      st('Word Processing', [
        'Introduction to Word Processing (Tabs and Ribbons of Word Processing)'
      ]),
      st('Presentation', [
        'Introduction to MS-PowerPoint (Tabs and Ribbons of MS-PowerPoint)',
        'Introduction to MS-PowerPoint'
      ]),
      st('Programming and Databases', [
        'Introduction to Databases, Algorithm and Programming',
        'Introduction to Electronic Spreadsheet (Tabs and Ribbons Manipulation)',
        'Introduction to Electronic Spreadsheet'
      ]),
      st('Internet and Social Media', [
        'Network Overview',
        'Web Browsers and Web Pages',
        'Surfing the World Wide Web',
        'Favourite Places and Search Engine',
        'Using Online Forms',
        'Customizing Your Browser',
        'Electronic Mail',
        'Internet of Things (IoT)',
        'Digital Literacy',
        'Internet Etiquette'
      ]),
      st('Health and Safety in Using ICT Tools', [
        'Health and Safety in Using ICT Tools'
      ])
    ],
    'Creative Arts': [
      st('Visual Arts', [
        'Thinking and Exploring Ideas',
        'Planning, Making and Composing',
        'Displaying and Sharing',
        'Appreciating and Appraising'
      ]),
      st('Performing Arts', [
        'Thinking and Exploring Ideas',
        'Planning, Making and Composing',
        'Displaying and Sharing',
        'Appreciating and Appraising'
      ])
    ],
    'English Language': [
      st('Oral Language', [
        'Songs',
        'Poems',
        'Story Telling',
        'Dramatisation and Role Play',
        'Conversation: Talking about Oneself, Family, People and Customs',
        'Listening Comprehension',
        'Asking and Answering Questions',
        'Giving and Following Commands, Instructions, Directions and Making Requests',
        'Presentation',
        'Asking and Answering Questions and Question Tags',
        'Giving and Following Commands, Instructions and Directions'
      ]),
      st('Reading', [
        'Phonics',
        'Word Families, Rhyming Endings and Common Digraphs',
        'Diphthongs',
        'Blends and Consonant Clusters',
        'Vocabulary',
        'Comprehension',
        'Silent Reading',
        'Fluency',
        'Summarising',
        'Word Families: Minimal Pairs and Common Digraphs'
      ]),
      st('Grammar Usage at Word and Phrase Levels', [
        'Nouns',
        'Determiners',
        'Pronouns',
        'Adjectives',
        'Verbs',
        'Adverbs',
        'Idiomatic Expressions',
        'Conjunctions',
        'Modals',
        'Prepositions',
        'Adjective Phrases',
        'Adverb Phrases',
        'Direct and Reported Speech'
      ]),
      st('Writing', [
        'Penmanship/Handwriting',
        'Paragraph Development',
        'Writing as a Process',
        'Narrative Writing',
        'Creative/Free Writing',
        'Descriptive Writing',
        'Argumentative/Persuasive Writing',
        'Expository/Informative Writing',
        'Letter Writing'
      ]),
      st('Using Writing Conventions/Grammar Usage', [
        'Using Punctuation',
        'Using Naming Words/Nouns',
        'Using Action Words',
        'Using Qualifying Words – Adjectives',
        'Using Adverbs',
        'Using Simple Prepositions',
        'Using Conjunctions',
        'Using Simple, Compound and Complex Sentences',
        'Spelling',
        'Using Capitalisation',
        'Naming Words/Nouns',
        'Using Qualifying Words – Adverbs'
      ]),
      st('Extensive Reading', [
        'Building the Love and Culture of Reading'
      ])
    ],
    'Ghanaian Language': [
      st('Oral Language (Listening and Speaking)', [
        'Songs',
        'Poems',
        'Listening and Story Telling',
        'Dramatisation and Role Play',
        'Conversation',
        'Talking about Oneself, Family, People and Places',
        'Asking and Answering Questions',
        'Giving and Following Commands/Instructions',
        'Presentation'
      ]),
      st('Reading', [
        'Phonics: Letter and Sound Knowledge',
        'Vocabulary (Sight and Content Vocabulary)',
        'Comprehension',
        'Silent Reading',
        'Fluency',
        'Summarising'
      ]),
      st('Writing', [
        'Penmanship/Handwriting'
      ]),
      st('Composition Writing', [
        'Narrative Writing',
        'Creative/Free Writing',
        'Descriptive Writing',
        'Persuasive Writing',
        'Argumentative Writing',
        'Informative/Academic Writing',
        'Literary Writing',
        'Letter Writing'
      ]),
      st('Writing Conventions/ Usage', [
        'Integrating Grammar in Written Language (Capitalization)',
        'Integrating Grammar in Written Language (Punctuation)',
        'Integrating Grammar in Written Language (Use of Action Words)',
        'Integrating Grammar in Written Language (Use of Qualifying Words)',
        'Integrating Grammar in Written Language (Use of Postpositions)',
        'Integrating Grammar in Written Language (Use of Simple and Compound Sentences)',
        'Integrating Grammar in Written Language (Spelling)',
        'Integrating Grammar in Written Language (Conjunctions)',
        'Integrating Grammar in Written Language (Capitalisation)'
      ]),
      st('Extensive Reading', [
        'Building the Love and Culture of Reading',
        'Read Aloud with Children',
        'Reading Texts, Poems, Narratives and Short Stories and Responding to Them'
      ])
    ],
    'History': [
      st('History as a Subject', [
        'Why and How We Study History'
      ]),
      st('My Country Ghana', [
        'The People of Ghana',
        'Major Historical Locations',
        'Some Selected Individuals'
      ]),
      st('Europeans in Ghana', [
        'Missionary Activities',
        'Impact of European Presence'
      ]),
      st('Colonisation and Developments under Colonial Rule in Ghana', [
        'Establishing British Rule in Ghana',
        'Social Developments Under Colonial Rule',
        'Economic Developments Under Colonial Rule',
        'Political Developments Under Colonial Rule'
      ]),
      st('Independent Ghana', [
        'The Republics',
        'Military Rule'
      ]),
      st('Journey to Independence', [
        'Early Protest Movements',
        'Formation of Political Parties',
        'Ghana Gains Independence'
      ])
    ],
    'Mathematics': [
      st('Number', [
        'Counting, Representation, Cardinality & Ordinality',
        'Number Operations',
        'Fractions',
        'Ratios and Proportion'
      ]),
      st('Algebra', [
        'Patterns and Relationships',
        'Unknowns, Expressions and Equations',
        'Algebraic Expressions',
        'Variables and Equations'
      ]),
      st('Geometry and Measurement', [
        '2D and 3D Shapes',
        'Position/Transformation',
        'Measurement – Perimeter, Area, Capacity/Volume and Angle',
        'Measurement – Time',
        'Lines and Shapes',
        'Measurement – Angles',
        'Geometric Reasoning'
      ]),
      st('Data', [
        'Data Collection, Organisation, Presentation, Interpretation and Analysis',
        'Chance (Probability)'
      ])
    ],
    'Our World Our People': [
      st('All About Us', [
        'Nature of God',
        'Myself',
        'My Family and the Community',
        'Home and School'
      ]),
      st('All Around Us', [
        'The Environment and the Weather',
        'Plants and Animals',
        'Map Making and Land Marks',
        'Population and Settlement'
      ]),
      st('Our Beliefs and Values', [
        'Worship',
        'Festivals',
        'Basic Human Rights',
        'Being a Leader'
      ]),
      st('Our Nation Ghana', [
        'Being a Citizen',
        'Authority and Power',
        'Responsible Use of Resources',
        'Farming in Ghana'
      ]),
      st('My Global Community', [
        'Our Neighbouring Countries',
        'Introduction to Computing',
        'Sources of Information',
        'Technology in Communication'
      ])
    ],
    'Physical Education': [
      st('Motor Skills and Movement Patterns', [
        'Locomotor Movements',
        'Manipulative Skills',
        'Rhythmic Skills'
      ]),
      st('Movement Concepts, Principles and Strategies', [
        'Space Awareness',
        'Dynamics',
        'Relationships',
        'Body Management',
        'Strategies'
      ]),
      st('Physical Fitness', [
        'Aerobic Capacity',
        'Strength',
        'Endurance',
        'Flexibility',
        'Body Composition'
      ]),
      st('Physical Fitness Concepts, Principles and Strategies', [
        'Fitness Programmes',
        'Healthy Diet',
        'Safety and Injury',
        'Substances'
      ]),
      st('Values and Psycho-Social Concepts, Principles and Strategies', [
        'Self-Responsibility',
        'Social Interaction',
        'Group Dynamics',
        'Critical Thinking'
      ])
    ],
    'Religious and Moral Education': [
      st('God, His Creation and Attributes', [
        'God the Creator',
        'The Environment'
      ]),
      st('Religious Practices and their Moral Implications', [
        'Religious Worship, Prayer and other Religious Practices',
        'Religious Worship in the Three Major Religions in Ghana',
        'Festivals in the Three Major Religions'
      ]),
      st('Religious Leaders', [
        'The Call of the Leaders of the Three Major Religions',
        'Ministry of the Leaders of the Three Major Religions in Ghana',
        'The Latter Lives of Leaders of the Three Major Religions in Ghana'
      ]),
      st('The Family and Community', [
        'Roles and Relationships',
        'Commitment to God'
      ]),
      st('The Family and Commitment', [
        'The Family and the Community'
      ]),
      st('The Family, Authority and Obedience', [
        'Authority and Obedience',
        'Roles, Relationships in the Family and Character Formation'
      ])
    ],
    'Science': [
      st('Diversity of Matter', [
        'Living and Non-Living Things',
        'Materials'
      ]),
      st('Cycles', [
        'Earth Science',
        'Life Cycles of Organisms'
      ]),
      st('Systems', [
        'The Human Body Systems',
        'The Solar System',
        'Ecosystem'
      ]),
      st('Forces and Energy', [
        'Sources and Forms of Energy',
        'Electricity and Electronics',
        'Forces and Movement'
      ]),
      st('Humans and the Environment', [
        'Personal Hygiene and Sanitation',
        'Diseases',
        'Climate Change',
        'Science and Industry'
      ])
    ]
  };

  /* ---------------- Lookup tables ---------------- */
  const DATA = {};
  DATA['Ghana — GES / NaCCA'] = {
    KG: {},
    LOWER: GH_LOWER,
    UPPER: GH_UPPER,
    JHS: GH_JHS,
    SHS: {}
  };

  /* subject-name aliases between the app's subject lists and NaCCA titles */
  const ALIAS = {
    'creative arts and design': 'creative arts'
  };

  /* Level → band */
  function bandOf(level) {
    const l = String(level || '').trim();
    if (/^KG/i.test(l)) return 'KG';
    if (/^Basic\s*[123]$/i.test(l)) return 'LOWER';
    if (/^Basic\s*[456]$/i.test(l)) return 'UPPER';
    if (/^JHS/i.test(l)) return 'JHS';
    if (/^SHS/i.test(l)) return 'SHS';
    return '';
  }

  function subjectMatch(map, subject) {
    const key = String(subject || '').trim().toLowerCase();
    if (!key) return null;

    // map keys are Title Case, so compare normalised rather than by raw index
    const norm = s => s.toLowerCase()
      .replace(/\(\s*[^)]*\)/g, '')
      .replace(/\b(core|integrated|elective|general)\b/g, '')
      .replace(/&/g, 'and')
      .replace(/[^a-z0-9 ]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    const want = norm(key);
    for (const k of Object.keys(map)) {
      if (norm(k) === want) return map[k];
    }

    // fall back to a cross-level subject alias (e.g. "Creative Arts and Design" -> "Creative Arts")
    if (ALIAS[key]) {
      const alt = norm(ALIAS[key]);
      for (const k of Object.keys(map)) {
        if (norm(k) === alt) return map[k];
      }
    }
    return null;
  }

  /* Public API -------------------------------------------------- */
  TM.strandBand = bandOf;

  TM.strandsFor = function (country, level, subject) {
    const c = DATA[country];
    if (!c) return [];
    const map = c[bandOf(level)];
    if (!map) return [];
    return subjectMatch(map, subject) || [];
  };

  TM.subsFor = function (country, level, subject, strand) {
    const list = TM.strandsFor(country, level, subject);
    if (!list.length) return [];
    const want = String(strand || '').trim().toLowerCase();
    const hit = list.find(s => s.name.toLowerCase() === want);
    if (hit) return hit.subs.slice();
    const all = [];
    list.forEach(s => s.subs.forEach(x => { if (all.indexOf(x) === -1) all.push(x); }));
    return all;
  };

  TM.hasStrands = function (country, level, subject) {
    return TM.strandsFor(country, level, subject).length > 0;
  };

  const SOURCE = {
    KG: 'NaCCA KG curriculum',
    LOWER: 'NaCCA Standards-Based Curriculum (Basic 1–3)',
    UPPER: 'NaCCA Standards-Based Curriculum (Basic 4–6)',
    JHS: 'NaCCA Common Core Programme (JHS 1–3)',
    SHS: 'NaCCA Senior High School curriculum'
  };
  TM.strandSource = { 'Ghana — GES / NaCCA': 'NaCCA curriculum' };
  TM.strandSourceFor = function (country, level) {
    if (country !== 'Ghana — GES / NaCCA') return '';
    return SOURCE[bandOf(level)] || 'NaCCA curriculum';
  };
})();
