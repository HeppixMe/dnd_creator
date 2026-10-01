// Feldzuordnung für den englischen Charakterbogen.
//
// ERZEUGT - nicht von Hand bearbeiten:
//   node tools/sheet-en-felder.mjs
// Die 1:1-Namen stehen in tools/sheet-en-zuordnung.json, alles Übrige liest
// das Werkzeug aus der Vorlage (welcher Haken neben welcher Fertigkeit sitzt,
// welche Zauberzeile zu welchem Grad gehört ...).
//
// Links steht immer der KANONISCHE Name - so heißt das Feld in der deutschen
// Vorlage, und so setzt js/sheet-pdf.js es. Rechts das Feld des englischen
// Bogens.
window.DND_SHEET_FIELDS_EN = {
 "einfach": {
  "Name": "CharacterName",
  "Background": "Background",
  "Species": "Race ",
  "Alignment": "Alignment",
  "XP Points": "XP",
  "STR SCORE": "STR",
  "DEX SCORE": "DEX",
  "CON SCORE": "CON",
  "INT SCORE": "INT",
  "WIS SCORE": "WIS",
  "CHA SCORE": "CHA",
  "STR MOD": "STRmod",
  "DEX MOD": "DEXmod ",
  "CON MOD": "CONmod",
  "INT MOD": "INTmod",
  "WIS MOD": "WISmod",
  "CHA MOD": "CHamod",
  "STR SAVE": "ST Strength",
  "DEX SAVE": "ST Dexterity",
  "CON SAVE": "ST Constitution",
  "INT SAVE": "ST Intelligence",
  "Text Field71": "ST Wisdom",
  "CHA SAVE": "ST Charisma",
  "ACROBATICS": "Acrobatics",
  "ANIMAL HANDLING": "Animal",
  "ARCANA": "Arcana",
  "ATHLETICS": "Athletics",
  "DECEPTION": "Deception ",
  "HISTORY": "History ",
  "INSIGHT": "Insight",
  "INTIMIDATE": "Intimidation",
  "INVESTIGATION": "Investigation ",
  "MEDICINE": "Medicine",
  "NATURE": "Nature",
  "PERCEPTION": "Perception ",
  "PERFORMANCE": "Performance",
  "PERSUASION": "Persuasion",
  "RELIGION": "Religion",
  "SLEIGHT OF HAND": "SleightofHand",
  "STEALTH": "Stealth ",
  "SURVIVAL": "Survival",
  "PROF BONUS": "ProfBonus",
  "Armor Class": "AC",
  "init": "Initiative",
  "SPEED": "Speed",
  "PASSIVE PERCEPTION": "Passive",
  "Max HP": "HPMax",
  "Current HP": "HPCurrent",
  "Temp HP": "HPTemp",
  "Max HD": "HDTotal",
  "CP": "CP",
  "SP": "SP",
  "EP": "EP",
  "GP": "GP",
  "PP": "PP",
  "SPELLCASTING ABILITY": "SpellcastingAbility 2",
  "SPELL SAVE DC": "SpellSaveDC  2",
  "SPELL ATTACK BONUS": "SpellAtkBonus 2",
  "BACKSTORY / PERSONALITY": "Backstory"
 },
 "anhaengen": {
  "CLASS FEATURES 1": "Features and Traits",
  "CLASS FEATURES 2": "Features and Traits",
  "SPECIES TRAITS": "Feat+Traits",
  "FEATS": "Feat+Traits",
  "WEAPON PROF": "ProficienciesLang",
  "TOOL PROF": "ProficienciesLang",
  "LANGUAGES": "ProficienciesLang",
  "EQUIPMENT": "Equipment",
  "ATTUNMENT 1": "Equipment",
  "ATTUNMENT 2": "Equipment",
  "ATTUNMENT 3": "Equipment"
 },
 "waffen": [
  {
   "name": "Wpn Name",
   "bonus": "Wpn1 AtkBonus",
   "schaden": "Wpn1 Damage"
  },
  {
   "name": "Wpn Name 2",
   "bonus": "Wpn2 AtkBonus ",
   "schaden": "Wpn2 Damage "
  },
  {
   "name": "Wpn Name 3",
   "bonus": "Wpn3 AtkBonus  ",
   "schaden": "Wpn3 Damage "
  }
 ],
 "weiter": {
  "klasseStufe": "Klasse, Unterklasse und Stufe stehen im englischen Bogen in EINEM Feld",
  "ClassLevel": "ClassLevel",
  "inspiration": "Inspiration",
  "trefferwuerfelRest": "HD",
  "weitereAngriffe": "AttacksSpellcasting",
  "zauberklasse": "Spellcasting Class 2",
  "nameSeite2": "CharacterName 2",
  "merkmal": "PersonalityTraits ",
  "ideal": "Ideals",
  "bindung": "Bonds",
  "makel": "Flaws",
  "alter": "Age",
  "groesse": "Height",
  "gewicht": "Weight",
  "augen": "Eyes",
  "haut": "Skin",
  "haare": "Hair"
 },
 "rettung": {
  "STR SAVE": {
   "text": "ST Strength",
   "box": "Check Box 11"
  },
  "DEX SAVE": {
   "text": "ST Dexterity",
   "box": "Check Box 18"
  },
  "CON SAVE": {
   "text": "ST Constitution",
   "box": "Check Box 19"
  },
  "INT SAVE": {
   "text": "ST Intelligence",
   "box": "Check Box 20"
  },
  "Text Field71": {
   "text": "ST Wisdom",
   "box": "Check Box 21"
  },
  "CHA SAVE": {
   "text": "ST Charisma",
   "box": "Check Box 22"
  }
 },
 "fertigkeit": {
  "ACROBATICS": {
   "text": "Acrobatics",
   "box": "Check Box 23"
  },
  "ANIMAL HANDLING": {
   "text": "Animal",
   "box": "Check Box 24"
  },
  "ARCANA": {
   "text": "Arcana",
   "box": "Check Box 25"
  },
  "ATHLETICS": {
   "text": "Athletics",
   "box": "Check Box 26"
  },
  "DECEPTION": {
   "text": "Deception ",
   "box": "Check Box 27"
  },
  "HISTORY": {
   "text": "History ",
   "box": "Check Box 28"
  },
  "INSIGHT": {
   "text": "Insight",
   "box": "Check Box 29"
  },
  "INTIMIDATE": {
   "text": "Intimidation",
   "box": "Check Box 30"
  },
  "INVESTIGATION": {
   "text": "Investigation ",
   "box": "Check Box 31"
  },
  "MEDICINE": {
   "text": "Medicine",
   "box": "Check Box 32"
  },
  "NATURE": {
   "text": "Nature",
   "box": "Check Box 33"
  },
  "PERCEPTION": {
   "text": "Perception ",
   "box": "Check Box 34"
  },
  "PERFORMANCE": {
   "text": "Performance",
   "box": "Check Box 35"
  },
  "PERSUASION": {
   "text": "Persuasion",
   "box": "Check Box 36"
  },
  "RELIGION": {
   "text": "Religion",
   "box": "Check Box 37"
  },
  "SLEIGHT OF HAND": {
   "text": "SleightofHand",
   "box": "Check Box 38"
  },
  "STEALTH": {
   "text": "Stealth ",
   "box": "Check Box 39"
  },
  "SURVIVAL": {
   "text": "Survival",
   "box": "Check Box 40"
  }
 },
 "tod": {
  "erfolg": [
   "Check Box 12",
   "Check Box 13",
   "Check Box 14"
  ],
  "fehlschlag": [
   "Check Box 15",
   "Check Box 16",
   "Check Box 17"
  ]
 },
 "plaetze": {
  "1": {
   "total": "SlotsTotal 19",
   "rest": "SlotsRemaining 19"
  },
  "2": {
   "total": "SlotsTotal 20",
   "rest": "SlotsRemaining 20"
  },
  "3": {
   "total": "SlotsTotal 21",
   "rest": "SlotsRemaining 21"
  },
  "4": {
   "total": "SlotsTotal 22",
   "rest": "SlotsRemaining 22"
  },
  "5": {
   "total": "SlotsTotal 23",
   "rest": "SlotsRemaining 23"
  },
  "6": {
   "total": "SlotsTotal 24",
   "rest": "SlotsRemaining 24"
  },
  "7": {
   "total": "SlotsTotal 25",
   "rest": "SlotsRemaining 25"
  },
  "8": {
   "total": "SlotsTotal 26",
   "rest": "SlotsRemaining 26"
  },
  "9": {
   "total": "SlotsTotal 27",
   "rest": "SlotsRemaining 27"
  }
 },
 "zauber": {
  "0": [
   {
    "name": "Spells 1014"
   },
   {
    "name": "Spells 1016"
   },
   {
    "name": "Spells 1017"
   },
   {
    "name": "Spells 1018"
   },
   {
    "name": "Spells 1019"
   },
   {
    "name": "Spells 1020"
   },
   {
    "name": "Spells 1021"
   },
   {
    "name": "Spells 1022"
   }
  ],
  "1": [
   {
    "name": "Spells 1015",
    "box": "Check Box 251"
   },
   {
    "name": "Spells 1023",
    "box": "Check Box 309"
   },
   {
    "name": "Spells 1024",
    "box": "Check Box 3010"
   },
   {
    "name": "Spells 1025",
    "box": "Check Box 3011"
   },
   {
    "name": "Spells 1026",
    "box": "Check Box 3012"
   },
   {
    "name": "Spells 1027",
    "box": "Check Box 3013"
   },
   {
    "name": "Spells 1028",
    "box": "Check Box 3014"
   },
   {
    "name": "Spells 1029",
    "box": "Check Box 3015"
   },
   {
    "name": "Spells 1030",
    "box": "Check Box 3016"
   },
   {
    "name": "Spells 1031",
    "box": "Check Box 3017"
   },
   {
    "name": "Spells 1032",
    "box": "Check Box 3018"
   },
   {
    "name": "Spells 1033",
    "box": "Check Box 3019"
   }
  ],
  "2": [
   {
    "name": "Spells 1046",
    "box": "Check Box 313"
   },
   {
    "name": "Spells 1034",
    "box": "Check Box 310"
   },
   {
    "name": "Spells 1035",
    "box": "Check Box 3020"
   },
   {
    "name": "Spells 1036",
    "box": "Check Box 3021"
   },
   {
    "name": "Spells 1037",
    "box": "Check Box 3022"
   },
   {
    "name": "Spells 1038",
    "box": "Check Box 3023"
   },
   {
    "name": "Spells 1039",
    "box": "Check Box 3024"
   },
   {
    "name": "Spells 1040",
    "box": "Check Box 3025"
   },
   {
    "name": "Spells 1041",
    "box": "Check Box 3026"
   },
   {
    "name": "Spells 1042",
    "box": "Check Box 3027"
   },
   {
    "name": "Spells 1043",
    "box": "Check Box 3028"
   },
   {
    "name": "Spells 1044",
    "box": "Check Box 3029"
   },
   {
    "name": "Spells 1045",
    "box": "Check Box 3030"
   }
  ],
  "3": [
   {
    "name": "Spells 1048",
    "box": "Check Box 315"
   },
   {
    "name": "Spells 1047",
    "box": "Check Box 314"
   },
   {
    "name": "Spells 1049",
    "box": "Check Box 3031"
   },
   {
    "name": "Spells 1050",
    "box": "Check Box 3032"
   },
   {
    "name": "Spells 1051",
    "box": "Check Box 3033"
   },
   {
    "name": "Spells 1052",
    "box": "Check Box 3034"
   },
   {
    "name": "Spells 1053",
    "box": "Check Box 3035"
   },
   {
    "name": "Spells 1054",
    "box": "Check Box 3036"
   },
   {
    "name": "Spells 1055",
    "box": "Check Box 3037"
   },
   {
    "name": "Spells 1056",
    "box": "Check Box 3038"
   },
   {
    "name": "Spells 1057",
    "box": "Check Box 3039"
   },
   {
    "name": "Spells 1058",
    "box": "Check Box 3040"
   },
   {
    "name": "Spells 1059",
    "box": "Check Box 3041"
   }
  ],
  "4": [
   {
    "name": "Spells 1061",
    "box": "Check Box 317"
   },
   {
    "name": "Spells 1060",
    "box": "Check Box 316"
   },
   {
    "name": "Spells 1062",
    "box": "Check Box 3042"
   },
   {
    "name": "Spells 1063",
    "box": "Check Box 3043"
   },
   {
    "name": "Spells 1064",
    "box": "Check Box 3044"
   },
   {
    "name": "Spells 1065",
    "box": "Check Box 3045"
   },
   {
    "name": "Spells 1066",
    "box": "Check Box 3046"
   },
   {
    "name": "Spells 1067",
    "box": "Check Box 3047"
   },
   {
    "name": "Spells 1068",
    "box": "Check Box 3048"
   },
   {
    "name": "Spells 1069",
    "box": "Check Box 3049"
   },
   {
    "name": "Spells 1070",
    "box": "Check Box 3050"
   },
   {
    "name": "Spells 1071",
    "box": "Check Box 3051"
   },
   {
    "name": "Spells 1072",
    "box": "Check Box 3052"
   }
  ],
  "5": [
   {
    "name": "Spells 1074",
    "box": "Check Box 319"
   },
   {
    "name": "Spells 1073",
    "box": "Check Box 318"
   },
   {
    "name": "Spells 1075",
    "box": "Check Box 3053"
   },
   {
    "name": "Spells 1076",
    "box": "Check Box 3054"
   },
   {
    "name": "Spells 1077",
    "box": "Check Box 3055"
   },
   {
    "name": "Spells 1078",
    "box": "Check Box 3056"
   },
   {
    "name": "Spells 1079",
    "box": "Check Box 3057"
   },
   {
    "name": "Spells 1080",
    "box": "Check Box 3058"
   },
   {
    "name": "Spells 1081",
    "box": "Check Box 3059"
   }
  ],
  "6": [
   {
    "name": "Spells 1083",
    "box": "Check Box 321"
   },
   {
    "name": "Spells 1082",
    "box": "Check Box 320"
   },
   {
    "name": "Spells 1084",
    "box": "Check Box 3060"
   },
   {
    "name": "Spells 1085",
    "box": "Check Box 3061"
   },
   {
    "name": "Spells 1086",
    "box": "Check Box 3062"
   },
   {
    "name": "Spells 1087",
    "box": "Check Box 3063"
   },
   {
    "name": "Spells 1088",
    "box": "Check Box 3064"
   },
   {
    "name": "Spells 1089",
    "box": "Check Box 3065"
   },
   {
    "name": "Spells 1090",
    "box": "Check Box 3066"
   }
  ],
  "7": [
   {
    "name": "Spells 1092",
    "box": "Check Box 323"
   },
   {
    "name": "Spells 1091",
    "box": "Check Box 322"
   },
   {
    "name": "Spells 1093",
    "box": "Check Box 3067"
   },
   {
    "name": "Spells 1094",
    "box": "Check Box 3068"
   },
   {
    "name": "Spells 1095",
    "box": "Check Box 3069"
   },
   {
    "name": "Spells 1096",
    "box": "Check Box 3070"
   },
   {
    "name": "Spells 1097",
    "box": "Check Box 3071"
   },
   {
    "name": "Spells 1098",
    "box": "Check Box 3072"
   },
   {
    "name": "Spells 1099",
    "box": "Check Box 3073"
   }
  ],
  "8": [
   {
    "name": "Spells 10101",
    "box": "Check Box 325"
   },
   {
    "name": "Spells 10100",
    "box": "Check Box 324"
   },
   {
    "name": "Spells 10102",
    "box": "Check Box 3074"
   },
   {
    "name": "Spells 10103",
    "box": "Check Box 3075"
   },
   {
    "name": "Spells 10104",
    "box": "Check Box 3076"
   },
   {
    "name": "Spells 10105",
    "box": "Check Box 3077"
   },
   {
    "name": "Spells 10106",
    "box": "Check Box 3078"
   }
  ],
  "9": [
   {
    "name": "Spells 10108",
    "box": "Check Box 327"
   },
   {
    "name": "Spells 10107",
    "box": "Check Box 326"
   },
   {
    "name": "Spells 10109",
    "box": "Check Box 3079"
   },
   {
    "name": "Spells 101010",
    "box": "Check Box 3080"
   },
   {
    "name": "Spells 101011",
    "box": "Check Box 3081"
   },
   {
    "name": "Spells 101012",
    "box": "Check Box 3082"
   },
   {
    "name": "Spells 101013",
    "box": "Check Box 3083"
   }
  ]
 }
};
