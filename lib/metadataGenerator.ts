export interface GeneratedMetadata {
  title: string;
  description: string;
  tags: string[];
  hashtags: string[];
}

const mysteryTitles = [
  'The Dark Truth Behind',
  'Unsolved Mystery:',
  'The Haunting Case of',
  'What Really Happened to',
  'The Chilling Story of',
  'The Secret Behind',
  'The Mysterious Disappearance of',
  'The Untold Story of',
  'The Strange Case of',
  'The Hidden Truth About',
];

const crimeTitles = [
  'True Crime:',
  'The Shocking Truth About',
  'The Investigation of',
  'The Criminal Mind Behind',
  'Justice Delayed:',
  'The Dark Side of',
  'Crime Scene:',
  'The Real Story Behind',
  'Exposed:',
  'The Twisted Tale of',
];

const mysteryTags = [
  'mystery',
  'unsolved',
  'investigation',
  'thriller',
  'suspense',
  'dark',
  'enigma',
  'puzzling',
  'cryptic',
  'unexplained',
];

const crimeTags = [
  'true crime',
  'crime documentary',
  'criminal investigation',
  'crime story',
  'justice',
  'law enforcement',
  'detective',
  'forensic',
  'criminal psychology',
  'crime analysis',
];

const hindiTags = [
  'रहस्य',
  'अपराध',
  'सच्ची घटना',
  'जांच',
  'सस्पेंस',
];

const commonTags = [
  'documentary',
  'cinematic',
  'storytelling',
  'real story',
  'viral',
  '2025',
];

export class MetadataGenerator {
  generateMetadata(
    subject: string,
    language: 'english' | 'hindi' | 'hinglish' = 'english',
    isCrimeFocused: boolean = true
  ): GeneratedMetadata {
    const titlePrefixes = isCrimeFocused ? crimeTitles : mysteryTitles;
    const prefix = titlePrefixes[Math.floor(Math.random() * titlePrefixes.length)];

    const title = this.generateTitle(prefix, subject, language);
    const description = this.generateDescription(subject, language, isCrimeFocused);
    const tags = this.generateTags(language, isCrimeFocused);
    const hashtags = this.generateHashtags(language, isCrimeFocused);

    return {
      title,
      description,
      tags,
      hashtags,
    };
  }

  private generateTitle(prefix: string, subject: string, language: string): string {
    let title = `${prefix} ${subject}`;

    if (language === 'hindi') {
      const hindiPrefixes = [
        'रहस्यमयी सच:',
        'अनसुलझा रहस्य:',
        'सच्चा अपराध:',
        'खुलासा:',
      ];
      const hindiPrefix = hindiPrefixes[Math.floor(Math.random() * hindiPrefixes.length)];
      title = `${hindiPrefix} ${subject}`;
    } else if (language === 'hinglish') {
      title = `${prefix} ${subject} | Rahasya Aur Sachai`;
    }

    // Ensure title is under 100 characters
    if (title.length > 100) {
      title = title.substring(0, 97) + '...';
    }

    return title;
  }

  private generateDescription(
    subject: string,
    language: string,
    isCrimeFocused: boolean
  ): string {
    const disclaimer = isCrimeFocused
      ? '\n\n⚠️ DISCLAIMER: This content is for educational and entertainment purposes only. All information is based on publicly available sources and court records. We respect all individuals and do not intend to hurt anyone\'s sentiments.'
      : '\n\n⚠️ DISCLAIMER: This content is for entertainment purposes only.';

    let description = '';

    if (language === 'hindi') {
      description = `${subject} की यह कहानी आपको सोचने पर मजबूर कर देगी।\n\nइस वीडियो में हम खोजेंगे वो सच जो अब तक छुपा था। एक रहस्यमयी और रोमांचक सफर जो आपको अंत तक बांधे रखेगा।\n\n📌 इस चैनल को सब्सक्राइब करें और घंटी को दबाएं ताकि आप हर नई कहानी से अपडेट रहें।\n\n#Mystery #Crime #TrueCrime #Hindi`;
    } else if (language === 'hinglish') {
      description = `${subject} - Ek aise kahaani jo aapko shock kar degi!\n\nIs video mein hum explore karenge the dark truth behind this mysterious case. Kya yeh sach hai ya sirf ek conspiracy? Dekhiye poori investigation aur shocking revelations.\n\n📌 Subscribe karo aur bell icon dabao for more thrilling content!\n\n#Mystery #Crime #TrueCrime #Hinglish #Suspense`;
    } else {
      description = `Dive deep into the mysterious case of ${subject}.\n\nIn this cinematic documentary, we uncover the dark truth behind one of the most baffling ${
        isCrimeFocused ? 'criminal investigations' : 'mysteries'
      } of our time. Through detailed analysis and compelling storytelling, we piece together the events that shocked everyone.\n\n📌 Subscribe and hit the bell icon to never miss our thrilling content!\n\n#Mystery #TrueCrime #Documentary #Investigation`;
    }

    description += disclaimer;

    description += '\n\n────────────────────\n📧 Business Inquiries: contact@example.com\n🔗 Follow us for more content\n────────────────────';

    return description;
  }

  private generateTags(language: string, isCrimeFocused: boolean): string[] {
    const baseTags = isCrimeFocused ? [...crimeTags] : [...mysteryTags];
    const tags = [...baseTags, ...commonTags];

    if (language === 'hindi' || language === 'hinglish') {
      tags.push(...hindiTags);
    }

    return tags.slice(0, 30); // YouTube allows max 30 tags
  }

  private generateHashtags(language: string, isCrimeFocused: boolean): string[] {
    const baseHashtags = isCrimeFocused
      ? ['#TrueCrime', '#Crime', '#Investigation']
      : ['#Mystery', '#Unsolved', '#Thriller'];

    const hashtags = [...baseHashtags, '#Documentary', '#Viral', '#2025'];

    if (language === 'hindi') {
      hashtags.push('#Hindi', '#HindiCrime', '#IndianCrime');
    } else if (language === 'hinglish') {
      hashtags.push('#Hinglish', '#DesiCrime');
    }

    return hashtags;
  }

  sanitizeForCompliance(text: string): string {
    const restrictedWords = [
      'kill',
      'murder',
      'blood',
      'death',
      'violent',
      'brutal',
      'gore',
      'suicide',
      'rape',
    ];

    let sanitized = text;

    restrictedWords.forEach((word) => {
      const regex = new RegExp(`\\b${word}\\b`, 'gi');
      sanitized = sanitized.replace(regex, (match) => {
        return match.charAt(0) + '*'.repeat(match.length - 1);
      });
    });

    return sanitized;
  }
}

export const metadataGenerator = new MetadataGenerator();
