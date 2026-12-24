// Written by tools/fetch-frequencies.mjs. Do not edit by hand: run the tool.
//
// gnomAD v4.1. `from` says which set each row was read from: genomes (76,156 people, so about 152,000 copies of
// each autosomal spot) wherever the variant appears there, exomes (730,947 people) for the ones too rare to have
// turned up in the genomes. `af` is how often the changed letter is seen among those copies; `by` breaks it
// down by the groups gnomAD reports; `absent` means gnomAD has no record of it at all. Read 2026-12-24.

export const READ_ON = '2026-12-24';
export const SOURCE = 'gnomAD v4.1';
export const GROUPS = {
  afr: 'African / African-American',
  amr: 'Admixed American',
  eas: 'East Asian',
  nfe: 'European (non-Finnish)',
  fin: 'European (Finnish)',
  sas: 'South Asian',
  asj: 'Ashkenazi Jewish',
  mid: 'Middle Eastern'
};
export const FREQ = {
  rs334: {
    id: '11-5227002-T-A',
    label: 'HBB sickle',
    from: 'genomes',
    ac: 1937,
    an: 152294,
    af: 0.0127188,
    by: {
      amr: 0.00588,
      fin: 0,
      eas: 0,
      mid: 0,
      sas: 0.00228,
      asj: 0,
      afr: 0.04356,
      nfe: 0.00016
    }
  },
  rs113993960: {
    id: '7-117559590-ATCT-A',
    label: 'CFTR F508del',
    from: 'genomes',
    ac: 1200,
    an: 152206,
    af: 0.0078841,
    by: {
      amr: 0.00373,
      fin: 0.00151,
      eas: 0,
      mid: 0.0034,
      sas: 0.00311,
      asj: 0.00403,
      afr: 0.0026,
      nfe: 0.0143
    }
  },
  rs4988235: {
    id: '2-135851076-G-A',
    label: 'MCM6 lactase persistence (European)',
    from: 'genomes',
    ac: 60356,
    an: 152102,
    af: 0.3968127,
    by: {
      amr: 0.22746,
      fin: 0.57746,
      eas: 0.00212,
      mid: 0.06122,
      sas: 0.16349,
      asj: 0.13033,
      afr: 0.12106,
      nfe: 0.63528
    }
  },
  rs12913832: {
    id: '15-28120472-A-G',
    label: 'HERC2 blue eyes',
    from: 'genomes',
    ac: 74054,
    an: 152216,
    af: 0.486506,
    by: {
      amr: 0.24291,
      fin: 0.88546,
      eas: 0.00174,
      mid: 0.21088,
      sas: 0.09097,
      asj: 0.572,
      afr: 0.12608,
      nfe: 0.76357
    }
  },
  rs1805007: {
    id: '16-89919709-C-T',
    label: 'MC1R R151C',
    from: 'genomes',
    ac: 7045,
    an: 152352,
    af: 0.0462416,
    by: {
      amr: 0.01672,
      fin: 0.06991,
      eas: 0.00096,
      mid: 0.0068,
      sas: 0.00476,
      asj: 0.0746,
      afr: 0.01479,
      nfe: 0.07408
    }
  },
  rs3827760: {
    id: '2-108897145-A-G',
    label: 'EDAR V370A',
    from: 'genomes',
    ac: 10621,
    an: 152156,
    af: 0.0698034,
    by: {
      amr: 0.27329,
      fin: 0.05355,
      eas: 0.88541,
      mid: 0.0034,
      sas: 0.01663,
      asj: 0.01788,
      afr: 0.01334,
      nfe: 0.00693
    }
  },
  rs671: {
    id: '12-111803962-G-A',
    label: 'ALDH2*2',
    from: 'genomes',
    ac: 1193,
    an: 152174,
    af: 0.0078397,
    by: {
      amr: 0.00092,
      fin: 0.00009,
      eas: 0.22486,
      mid: 0,
      sas: 0.00083,
      asj: 0,
      afr: 0.00019,
      nfe: 0.00003
    }
  },
  rs333: {
    id: '3-46373452-TACAGTCAGTATCAATTCTGGAAGAATTTCCAG-T',
    label: 'CCR5-delta32',
    from: 'genomes',
    ac: 10914,
    an: 152152,
    af: 0.0717309,
    by: {
      amr: 0.03697,
      fin: 0.13497,
      eas: 0.00058,
      mid: 0.0137,
      sas: 0.01411,
      asj: 0.13026,
      afr: 0.02031,
      nfe: 0.1072
    }
  },
  rs67608943: {
    id: '1-55046549-C-G',
    label: 'PCSK9 Y142X',
    from: 'genomes',
    ac: 125,
    an: 152306,
    af: 0.0008207,
    by: {
      amr: 0.0002,
      fin: 0,
      eas: 0,
      mid: 0,
      sas: 0,
      asj: 0,
      afr: 0.00289,
      nfe: 0
    }
  },
  rs1801406: {
    id: '13-32337751-A-G',
    label: 'BRCA2 K1132K',
    from: 'genomes',
    ac: 43194,
    an: 152026,
    af: 0.2841225,
    by: {
      amr: 0.22415,
      fin: 0.31822,
      eas: 0.39791,
      mid: 0.29592,
      sas: 0.29312,
      asj: 0.30727,
      afr: 0.23026,
      nfe: 0.31648
    }
  },
  rs58596362: {
    id: '1-156138613-C-T',
    label: 'LMNA progeria',
    absent: true
  },
  rs1421085: {
    id: '16-53767042-T-C',
    label: 'FTO',
    from: 'genomes',
    ac: 46862,
    an: 152026,
    af: 0.3082499,
    by: {
      amr: 0.28872,
      fin: 0.42283,
      eas: 0.15397,
      mid: 0.38095,
      sas: 0.33173,
      asj: 0.51095,
      afr: 0.102,
      nfe: 0.41681
    }
  },
  rs17822931: {
    id: '16-48224287-C-T',
    label: 'ABCC11 dry earwax',
    from: 'genomes',
    ac: 21545,
    an: 152196,
    af: 0.1415609,
    by: {
      amr: 0.11251,
      fin: 0.2432,
      eas: 0.83881,
      mid: 0.07483,
      sas: 0.42623,
      asj: 0.11319,
      afr: 0.02848,
      nfe: 0.12806
    }
  },
  rs121908909: {
    id: '2-166277133-C-T',
    label: 'SCN9A W908X',
    from: 'exomes',
    ac: 1,
    an: 1461836,
    af: 7e-7,
    by: {
      amr: 0,
      fin: 0,
      mid: 0,
      nfe: 0,
      sas: 0.00001,
      asj: 0,
      eas: 0,
      afr: 0
    }
  },
  rs121908668: {
    id: '11-68357673-G-T',
    label: 'LRP5 G171V',
    from: 'exomes',
    ac: 1,
    an: 1461772,
    af: 7e-7,
    by: {
      amr: 0,
      fin: 0,
      mid: 0,
      nfe: 0,
      sas: 0,
      asj: 0.00004,
      eas: 0,
      afr: 0
    }
  }
};
