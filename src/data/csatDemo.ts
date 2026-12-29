import { defaultLabels, type CsatField, type CsatLabels, type CsatVariant } from '../components/InboxSettings/csatVariants';
import { INBOX_NAMES } from './settingsDemo';

const FIELDS: CsatField[] = [
  {
    id: 'language',
    name: 'Language',
    options: [
      { id: 'hi', label: 'Hindi' },
      { id: 'ta', label: 'Tamil' },
      { id: 'bn', label: 'Bengali' },
      { id: 'te', label: 'Telugu' },
    ],
  },
  {
    id: 'issue',
    name: 'Issue category',
    options: [
      { id: 'delivery', label: 'Delivery' },
      { id: 'payment', label: 'Payment' },
    ],
  },
];

/** Demo: one inbox has no single-select field attached, to show what that looks like. */
export const demoCsatFields = (inboxName: string): CsatField[] => (inboxName === 'Bluebird Logistics' ? [] : FIELDS);

/** Demo: one inbox is still on link-based CSAT, to show the hint that variants need Embedded. */
export const demoCsatFormat = (inboxName: string) => (inboxName === 'Nonucare Support' ? 'link' : 'embedded');

const hindiLabels: CsatLabels = {
  ratings: {
    '5': { title: 'बहुत अच्छा', description: 'बहुत संतुष्ट' },
    '4': { title: 'अच्छा', description: 'संतुष्ट' },
    '3': { title: 'ठीक', description: 'न अच्छा न बुरा' },
    '2': { title: 'बुरा', description: 'असंतुष्ट' },
    '1': { title: 'बहुत बुरा', description: 'बहुत असंतुष्ट' },
  },
  listButton: 'रेटिंग दें',
  listFooter: 'अपनी रेटिंग चुनें',
  listSection: 'आपकी रेटिंग',
  textInstruction: 'कृपया अपना अनुभव बताएं',
};

const hindi: CsatVariant = {
  id: 'hindi',
  name: 'Hindi',
  on: true,
  fieldId: 'language',
  optionId: 'hi',
  scale: '5',
  message: '{{contact_name}}, {{agent_name}} से हुई बातचीत को रेट करें',
  reminderMessage: 'आपकी रेटिंग अभी बाकी है',
  feedbackPrompt: 'कृपया अपने अनुभव के बारे में और बताएं',
  thankYou: 'आपके फ़ीडबैक के लिए धन्यवाद',
  labels: hindiLabels,
};

/** Demo: the first inbox has a variant in each condition a list row can be in. */
export const demoCsatVariants = (inboxName: string): CsatVariant[] =>
  inboxName === INBOX_NAMES[0]
    ? [
        hindi,
        {
          ...hindi,
          id: 'tamil',
          name: 'Tamil',
          on: false,
          optionId: 'ta',
          scale: '3',
          message: 'உங்கள் அனுபவத்தை மதிப்பிடுங்கள்',
          reminderMessage: 'உங்கள் மதிப்பீட்டிற்காக காத்திருக்கிறோம்',
          feedbackPrompt: 'உங்கள் அனுபவத்தைப் பற்றி மேலும் சொல்லுங்கள்',
          thankYou: 'உங்கள் கருத்துக்கு நன்றி',
          labels: defaultLabels('3'),
        },
        { ...hindi, id: 'marathi', name: 'Marathi', optionId: 'mr' },
      ]
    : [];
