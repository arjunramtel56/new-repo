// Nepal: 7 provinces and 77 districts.

export type Province = {
  code: string;
  name: string;
  nameNp: string;
  districts: string[];
};

export const PROVINCES: Province[] = [
  {
    code: "KOSHI",
    name: "Koshi",
    nameNp: "कोशी",
    districts: [
      "Bhojpur", "Dhankuta", "Ilam", "Jhapa", "Khotang", "Morang", "Okhaldhunga",
      "Panchthar", "Sankhuwasabha", "Solukhumbu", "Sunsari", "Taplejung", "Terhathum", "Udayapur",
    ],
  },
  {
    code: "MADHESH",
    name: "Madhesh",
    nameNp: "मधेश",
    districts: [
      "Bara", "Dhanusha", "Mahottari", "Parsa", "Rautahat", "Saptari", "Sarlahi", "Siraha",
    ],
  },
  {
    code: "BAGMATI",
    name: "Bagmati",
    nameNp: "बागमती",
    districts: [
      "Bhaktapur", "Chitwan", "Dhading", "Dolakha", "Kathmandu", "Kavrepalanchok",
      "Lalitpur", "Makwanpur", "Nuwakot", "Ramechhap", "Rasuwa", "Sindhuli", "Sindhupalchok",
    ],
  },
  {
    code: "GANDAKI",
    name: "Gandaki",
    nameNp: "गण्डकी",
    districts: [
      "Baglung", "Gorkha", "Kaski", "Lamjung", "Manang", "Mustang", "Myagdi",
      "Nawalpur", "Parbat", "Syangja", "Tanahun",
    ],
  },
  {
    code: "LUMBINI",
    name: "Lumbini",
    nameNp: "लुम्बिनी",
    districts: [
      "Arghakhanchi", "Banke", "Bardiya", "Dang", "Eastern Rukum", "Gulmi",
      "Kapilvastu", "Parasi", "Palpa", "Pyuthan", "Rolpa", "Rupandehi",
    ],
  },
  {
    code: "KARNALI",
    name: "Karnali",
    nameNp: "कर्णाली",
    districts: [
      "Dailekh", "Dolpa", "Humla", "Jajarkot", "Jumla", "Kalikot", "Mugu",
      "Salyan", "Surkhet", "Western Rukum",
    ],
  },
  {
    code: "SUDURPASHCHIM",
    name: "Sudurpashchim",
    nameNp: "सुदूरपश्चिम",
    districts: [
      "Achham", "Baitadi", "Bajhang", "Bajura", "Dadeldhura", "Darchula",
      "Doti", "Kailali", "Kanchanpur",
    ],
  },
];

export const ALL_DISTRICTS = PROVINCES.flatMap((province) => province.districts);

export function provinceOf(district: string): Province | undefined {
  return PROVINCES.find((province) => province.districts.includes(district));
}
