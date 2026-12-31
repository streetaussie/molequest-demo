const ELEMENTS_DATA={
  "_help": "All element data. To add an element, copy one block and change it. Bond lengths are in angstroms, written as Letter-Letter-Order in alphabetical order, e.g. C-H-1.",
  "elements": {
    "H": {
      "name": "Hydrogen",
      "color": "#597C7A",
      "textColor": "#FFFFFF",
      "radius": 0.3,
      "mass": 1.008,
      "number": 1,
      "valenceElectrons": 1,
      "config": "1s¹",
      "lonePairs": 0,
      "unpaired": 1,
      "usuallyBonds": 1,
      "angles": {
        "default": 109.5
      }
    },
    "C": {
      "name": "Carbon",
      "color": "#95BBAA",
      "textColor": "#101820",
      "radius": 0.48,
      "mass": 12.011,
      "number": 6,
      "valenceElectrons": 4,
      "config": "1s² 2s² 2p²",
      "lonePairs": 1,
      "unpaired": 2,
      "usuallyBonds": 4,
      "angles": {
        "2": 180,
        "3": 120,
        "default": 109.5
      }
    },
    "O": {
      "name": "Oxygen",
      "color": "#7E9270",
      "textColor": "#101820",
      "radius": 0.44,
      "mass": 15.999,
      "number": 8,
      "valenceElectrons": 6,
      "config": "1s² 2s² 2p⁴",
      "lonePairs": 2,
      "unpaired": 2,
      "usuallyBonds": 2,
      "angles": {
        "3": 107,
        "allH": 104.5,
        "default": 105
      }
    },
    "N": {
      "name": "Nitrogen",
      "color": "#9AAD8C",
      "textColor": "#101820",
      "radius": 0.46,
      "mass": 14.007,
      "number": 7,
      "valenceElectrons": 5,
      "config": "1s² 2s² 2p³",
      "lonePairs": 1,
      "unpaired": 3,
      "usuallyBonds": 3,
      "angles": {
        "4": 109.5,
        "3": 107,
        "default": 120
      }
    },
    "P": {
      "name": "Phosphorus",
      "color": "#839EB2",
      "textColor": "#101820",
      "radius": 0.53,
      "mass": 30.974,
      "number": 15,
      "valenceElectrons": 5,
      "config": "1s² 2s² 2p⁶ 3s² 3p³",
      "lonePairs": 1,
      "unpaired": 3,
      "usuallyBonds": 3,
      "angles": {
        "3": 100.5,
        "4": 109.5,
        "default": 100.5
      }
    },
    "S": {
      "name": "Sulfur",
      "color": "#667B8D",
      "textColor": "#000000",
      "radius": 0.52,
      "mass": 32.06,
      "number": 16,
      "valenceElectrons": 6,
      "config": "1s² 2s² 2p⁶ 3s² 3p⁴",
      "lonePairs": 2,
      "unpaired": 2,
      "usuallyBonds": 2,
      "angles": {
        "2": 103,
        "default": 103
      }
    },
    "Cl": {
      "name": "Chlorine",
      "color": "#9A8CB1",
      "textColor": "#101820",
      "radius": 0.52,
      "mass": 35.45,
      "number": 17,
      "valenceElectrons": 7,
      "config": "1s² 2s² 2p⁶ 3s² 3p⁵",
      "lonePairs": 3,
      "unpaired": 1,
      "usuallyBonds": 1,
      "angles": {
        "default": 109.5
      }
    },
    "F": {
      "name": "Fluorine",
      "color": "#B293B2",
      "textColor": "#101820",
      "radius": 0.4,
      "mass": 18.998,
      "number": 9,
      "valenceElectrons": 7,
      "config": "1s² 2s² 2p⁵",
      "lonePairs": 3,
      "unpaired": 1,
      "usuallyBonds": 1,
      "angles": {
        "default": 109.5
      }
    },
    "B": {
      "name": "Boron",
      "color": "#C58291",
      "textColor": "#101820",
      "radius": 0.42,
      "mass": 10.81,
      "number": 5,
      "valenceElectrons": 3,
      "config": "1s² 2s² 2p¹",
      "lonePairs": 0,
      "unpaired": 3,
      "usuallyBonds": 3,
      "angles": {
        "3": 120,
        "default": 120
      }
    },
    "Si": {
      "name": "Silicon",
      "color": "#C68E78",
      "textColor": "#101820",
      "radius": 0.55,
      "mass": 28.085,
      "number": 14,
      "valenceElectrons": 4,
      "config": "1s² 2s² 2p⁶ 3s² 3p²",
      "lonePairs": 1,
      "unpaired": 2,
      "usuallyBonds": 4,
      "angles": {
        "2": 180,
        "3": 120,
        "default": 109.5
      }
    },
    "Br": {
      "name": "Bromine",
      "color": "#D4B46F",
      "textColor": "#101820",
      "radius": 0.56,
      "mass": 79.904,
      "number": 35,
      "valenceElectrons": 7,
      "config": "[Ar] 3d¹⁰ 4s² 4p⁵",
      "lonePairs": 3,
      "unpaired": 1,
      "usuallyBonds": 1,
      "angles": {
        "default": 109.5
      }
    },
    "I": {
      "name": "Iodine",
      "color": "#E6D7B8",
      "textColor": "#101820",
      "radius": 0.63,
      "mass": 126.904,
      "number": 53,
      "valenceElectrons": 7,
      "config": "[Kr] 4d¹⁰ 5s² 5p⁵",
      "lonePairs": 3,
      "unpaired": 1,
      "usuallyBonds": 1,
      "angles": {
        "default": 109.5
      }
    }
  },
  "bondLengths": {
    "H-H-1": 0.74,
    "C-H-1": 1.09,
    "H-O-1": 0.96,
    "H-N-1": 1.01,
    "C-C-1": 1.54,
    "C-C-2": 1.34,
    "C-C-3": 1.2,
    "C-O-1": 1.43,
    "C-O-2": 1.21,
    "C-O-3": 1.13,
    "C-N-1": 1.47,
    "C-N-2": 1.28,
    "C-N-3": 1.16,
    "O-O-1": 1.48,
    "O-O-2": 1.21,
    "N-N-1": 1.45,
    "N-N-2": 1.25,
    "N-N-3": 1.1,
    "N-O-1": 1.4,
    "N-O-2": 1.21,
    "C-Cl-1": 1.77,
    "C-F-1": 1.35,
    "C-S-1": 1.82,
    "C-S-2": 1.56,
    "Cl-Cl-1": 1.99,
    "Cl-F-1": 1.63,
    "Cl-H-1": 1.27,
    "Cl-O-1": 1.7,
    "Cl-O-2": 1.48,
    "F-F-1": 1.42,
    "F-H-1": 0.92,
    "Cl-N-1": 1.76,
    "F-N-1": 1.37,
    "F-O-1": 1.42,
    "C-P-1": 1.86,
    "Cl-P-1": 2.04,
    "F-P-1": 1.56,
    "H-P-1": 1.42,
    "O-P-1": 1.63,
    "O-P-2": 1.48,
    "P-P-1": 2.21,
    "P-S-1": 2.1,
    "P-S-2": 1.92,
    "Cl-S-1": 2.01,
    "F-S-1": 1.56,
    "H-S-1": 1.34,
    "O-S-1": 1.58,
    "O-S-2": 1.43,
    "S-S-1": 2.05,
    "S-S-2": 1.89,
    "B-F-1": 1.31,
    "B-Cl-1": 1.75,
    "B-H-1": 1.19,
    "Cl-Si-1": 2.02,
    "F-Si-1": 1.554,
    "H-Si-1": 1.48,
    "O-Si-1": 1.51,
    "Br-H-1": 1.41,
    "Br-Br-1": 2.28,
    "Br-Cl-1": 2.136,
    "Br-C-1": 1.94,
    "H-I-1": 1.61,
    "I-I-1": 2.67,
    "Cl-I-1": 2.32,
    "C-I-1": 2.14,
    "O-Si-2": 1.46,
    "B-Br-1": 1.893,
    "Br-I-1": 2.469
  }
};
