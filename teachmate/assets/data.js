/* TeachMate — offline curriculum data
   Country → levels → subject lists. Everything works without internet. */
(function () {
  'use strict';

  const GENERIC = [
    'English Language', 'Mathematics', 'Science', 'Social Studies',
    'Computing / ICT', 'Religious and Moral Education', 'Creative Arts',
    'Physical Education', 'Local Language', 'Life Skills', 'Business Studies',
    'Agriculture'
  ];

  const g = (a, b, p) => Array.from({ length: b - a + 1 }, (_, i) => p + (a + i));

  window.CURRICULA = [
    {
      name: 'Ghana — GES / NaCCA',
      levels: ['KG 1', 'KG 2', 'Basic 1', 'Basic 2', 'Basic 3', 'Basic 4', 'Basic 5', 'Basic 6',
               'JHS 1', 'JHS 2', 'JHS 3', 'SHS 1', 'SHS 2', 'SHS 3'],
      rules: [
        [/^KG/, ['Language and Literacy', 'Numeracy', 'Our World Our People', 'Creative Arts', 'Physical Education']],
        [/^Basic [1-3]$/, ['English Language', 'Mathematics', 'Science', 'Our World Our People', 'Creative Arts', 'Ghanaian Language', 'Physical Education', 'Computing']],
        [/^Basic [4-6]$/, ['English Language', 'Mathematics', 'Science', 'History', 'Our World Our People', 'Creative Arts', 'Ghanaian Language', 'Computing', 'Religious and Moral Education', 'Physical Education']],
        [/^JHS/, ['English Language', 'Mathematics', 'Integrated Science', 'Social Studies', 'Computing', 'Creative Arts and Design', 'Career Technology', 'Ghanaian Language', 'Religious and Moral Education', 'French', 'Physical Education']],
        [/^SHS/, ['English Language', 'Core Mathematics', 'Integrated Science', 'Social Studies', 'ICT',
                  'Elective Mathematics', 'Physics', 'Chemistry', 'Biology', 'Economics', 'Government',
                  'Geography', 'Literature in English', 'Christian Religious Studies', 'Islamic Religious Studies',
                  'Business Management', 'Financial Accounting', 'Costing', 'General Agriculture',
                  'Technical Drawing', 'Graphic Design', 'French', 'Ghanaian Language']]
      ],
      generic: GENERIC
    },
    {
      name: 'Nigeria — NERDC',
      levels: [...g(1, 6, 'Primary '), ...g(1, 3, 'JSS '), ...g(1, 3, 'SSS ')],
      rules: [
        [/^Primary/, ['English Studies', 'Mathematics', 'Basic Science and Technology', 'National Values Education', 'Cultural and Creative Arts', 'Nigerian Language', 'Pre-Vocational Studies', 'Arabic', 'French', 'Physical and Health Education']],
        [/^JSS/, ['English Studies', 'Mathematics', 'Basic Science', 'Basic Technology', 'Business Studies', 'Social Studies', 'Civic Education', 'Cultural and Creative Arts', 'Nigerian Language', 'French', 'Physical and Health Education', 'Computer Studies', 'Home Economics', 'Agricultural Science']],
        [/^SSS/, ['English Language', 'Mathematics', 'Civic Education', 'Biology', 'Chemistry', 'Physics', 'Further Mathematics', 'Economics', 'Government', 'Literature in English', 'Geography', 'Agricultural Science', 'Financial Accounting', 'Commerce', 'Christian Religious Studies', 'Islamic Religious Studies', 'Technical Drawing', 'Food and Nutrition', 'Computer Science']]
      ],
      generic: GENERIC
    },
    {
      name: 'Kenya — KICD / CBC',
      levels: ['PP1', 'PP2', ...g(1, 9, 'Grade ')],
      rules: [
        [/^PP/, ['Language', 'Mathematical Activities', 'Environmental Activities', 'Psychomotor and Creative Activities', 'Religious Education']],
        [/^Grade [1-3]$/, ['English', 'Kiswahili', 'Mathematics', 'Environmental Activities', 'Hygiene and Nutrition', 'Religious Education', 'Creative Arts', 'Indigenous Language']],
        [/^Grade [4-6]$/, ['English', 'Kiswahili', 'Mathematics', 'Science and Technology', 'Social Studies', 'Religious Education', 'Creative Arts', 'Agriculture and Nutrition']],
        [/^Grade [7-9]$/, ['English', 'Kiswahili', 'Mathematics', 'Integrated Science', 'Social Studies', 'Religious Education', 'Creative Arts and Sports', 'Agriculture and Nutrition', 'Pre-Technical Studies', 'Business Studies', 'Health Education']]
      ],
      generic: GENERIC
    },
    {
      name: 'South Africa — CAPS',
      levels: ['Grade R', ...g(1, 12, 'Grade ')],
      rules: [
        [/^Grade (R|[1-3])$/, ['Home Language', 'First Additional Language', 'Mathematics', 'Life Skills']],
        [/^Grade [4-6]$/, ['Home Language', 'First Additional Language', 'Mathematics', 'Natural Sciences and Technology', 'Social Sciences', 'Life Skills']],
        [/^Grade [7-9]$/, ['Home Language', 'First Additional Language', 'Mathematics', 'Natural Sciences', 'Technology', 'Social Sciences', 'Life Orientation', 'Economic and Management Sciences', 'Creative Arts']],
        [/^Grade 1[0-2]$/, ['Home Language', 'First Additional Language', 'Mathematics', 'Mathematical Literacy', 'Life Orientation', 'Accounting', 'Business Studies', 'Economics', 'Life Sciences', 'Physical Sciences', 'Geography', 'History', 'Consumer Studies', 'Tourism', 'Computer Applications Technology']]
      ],
      generic: GENERIC
    },
    {
      name: 'Zambia — ZEC / CBC',
      levels: g(1, 12, 'Grade '),
      rules: [
        [/^Grade [1-6]$/, ['English', 'Mathematics', 'Integrated Science', 'Social Studies', 'Zambian Language', 'Creative and Technology Studies', 'Religious Education']],
        [/^Grade [7-9]$/, ['English', 'Mathematics', 'Integrated Science', 'Social Studies', 'Business Studies', 'Agricultural Science', 'Religious Education', 'Zambian Language']],
        [/^Grade 1[0-2]$/, ['English', 'Mathematics', 'Biology', 'Chemistry', 'Physics', 'Geography', 'History', 'Civic Education', 'Business Studies', 'Agricultural Science', 'Accounts']]
      ],
      generic: GENERIC
    },
    {
      name: 'Uganda — NCDC',
      levels: [...g(1, 7, 'P'), ...g(1, 6, 'S')],
      rules: [
        [/^P[1-3]$/, ['English', 'Mathematics', 'Literacy', 'Religious Education', 'Creative Arts']],
        [/^P[4-7]$/, ['English', 'Mathematics', 'Science', 'Social Studies', 'Religious Education', 'Creative Arts', 'Local Language']],
        [/^S/, ['English', 'Mathematics', 'Biology', 'Chemistry', 'Physics', 'Geography', 'History', 'Entrepreneurship', 'ICT', 'Agriculture', 'Literature in English']]
      ],
      generic: GENERIC
    },
    {
      name: 'Tanzania — TIE / CBC',
      levels: [...g(1, 7, 'Standard '), ...g(1, 6, 'Form ')],
      rules: [
        [/^Standard/, ['Kiswahili', 'English', 'Mathematics', 'Science and Technology', 'Social Studies', 'Civics and Moral Education', 'Vocational Skills']],
        [/^Form/, ['Kiswahili', 'English', 'Basic Mathematics', 'Biology', 'Chemistry', 'Physics', 'Geography', 'History', 'Civics', 'Book Keeping', 'Commerce']]
      ],
      generic: GENERIC
    },
    {
      name: 'Rwanda — Competence-Based Curriculum',
      levels: [...g(1, 6, 'P'), ...g(1, 6, 'S')],
      rules: [],
      generic: GENERIC
    },
    {
      name: 'Zimbabwe — Heritage-Based Curriculum',
      levels: [...g(1, 7, 'Grade '), ...g(1, 6, 'Form ')],
      rules: [],
      generic: GENERIC
    },
    {
      name: 'Malawi — MoEST / MANEB',
      levels: [...g(1, 8, 'Standard '), ...g(1, 4, 'Form ')],
      rules: [],
      generic: GENERIC
    },
    {
      name: 'Liberia — National Curriculum',
      levels: g(1, 12, 'Grade '),
      rules: [],
      generic: GENERIC
    },
    {
      name: 'Sierra Leone — National Curriculum Framework',
      levels: [...g(1, 6, 'Class '), ...g(1, 3, 'JSS '), ...g(1, 4, 'SSS ')],
      rules: [],
      generic: GENERIC
    },
    {
      name: 'Cameroon — English & French systems',
      levels: [...g(1, 6, 'Class '), ...g(1, 7, 'Form ')],
      rules: [],
      generic: GENERIC
    },
    {
      name: 'Cambridge International',
      levels: [...g(1, 9, 'Stage '), 'IGCSE', 'AS Level', 'A Level'],
      rules: [
        [/^Stage [1-6]$/, ['English', 'Mathematics', 'Science', 'Global Perspectives', 'Computing', 'Art and Design', 'Music', 'Physical Education', 'French']],
        [/^(Stage [7-9]|IGCSE)$/, ['English', 'Mathematics', 'Science', 'Global Perspectives', 'Computer Science', 'Geography', 'History', 'Biology', 'Chemistry', 'Physics', 'Business Studies', 'Economics', 'Art and Design']],
        [/^(AS|A) Level$/, ['Mathematics', 'Biology', 'Chemistry', 'Physics', 'Economics', 'Business', 'Geography', 'History', 'Psychology', 'Computer Science', 'Literature in English', 'Accounting']]
      ],
      generic: GENERIC
    },
    {
      name: 'Papua New Guinea — SBC',
      levels: g(1, 12, 'Grade '),
      rules: [],
      generic: GENERIC
    },
    { name: 'Other / International', levels: g(1, 12, 'Grade '), rules: [], generic: GENERIC }
  ];

  window.LANGUAGES = [
    'English', 'Twi (Akan)', 'Fante', 'Ewe', 'Ga', 'Dagbani', 'Hausa',
    'Swahili', 'Yoruba', 'Igbo', 'French', 'Portuguese', 'Afrikaans',
    'isiZulu', 'Nigerian Pidgin', 'Mixed English + local language'
  ];

  const TM = window.TM = window.TM || {};

  function find(name) {
    return window.CURRICULA.find(c => c.name === name) || window.CURRICULA[0];
  }

  TM.levelsFor = function (name) {
    return find(name).levels.slice();
  };

  TM.subjectsFor = function (name, level) {
    const c = find(name);
    for (const [re, list] of c.rules) {
      if (re.test(level || '')) return list.slice();
    }
    return c.generic.slice();
  };

  TM.countryShort = function (name) {
    return String(name || '').split('—')[0].trim() || 'Africa';
  };
})();
