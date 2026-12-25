// Real human variants, with their real names and their real numbers.
//
// Every entry here is a variant you can look up: the rsID is dbSNP's, the position is GRCh38, the ClinVar
// accession is the one clinical laboratories file against, and the frequency comes from js/frequencies.js,
// which is read from gnomAD by tools/fetch-frequencies.mjs rather than typed in.
//
// `kind` is the class of change, the same vocabulary chapter 2 uses. `lesson` is the one thing this variant is
// here to teach, and the gallery can be sorted by it.

// A frequency counts copies of a letter, not people. Everybody carries two copies of each chromosome, so the
// share of people with at least one copy of a variant is 1 − (1 − af)², which for anything common is close to
// twice the frequency: 28% of copies is 49% of people. The site says "three people in ten" where it meant
// "28% of copies" three times, so wherever a chapter wants a share of people it asks for one here.
export const carriers = (af) => 1 - (1 - af) ** 2;

export const KINDS = {
  missense: 'one amino acid swapped',
  synonymous: 'the protein is unchanged',
  nonsense: 'an early stop',
  frameshift: 'the reading frame moves',
  inframe: 'letters out, frame intact',
  regulatory: 'nothing coding changes',
};

export const VARIANTS = [
  {
    rs: 'rs334', gene: 'HBB', name: 'Sickle cell', kind: 'missense',
    change: 'chr11:5,227,002 T→A', protein: 'Glu → Val, sixth amino acid of β-globin',
    what: `One letter turns a water-loving amino acid on the outside of haemoglobin into an oily one. Oily
           patches stick to each other, the molecules line up into stiff fibres, and the red cell goes from a
           soft disc to a crescent that jams in small vessels.`,
    lesson: `Two copies cause sickle cell anaemia. One copy mostly does not, and gives real protection against
             severe malaria — which is why the letter is common exactly where malaria is, and rare elsewhere.`,
    clinvar: '15333', clinsig: 'Pathogenic',
  },
  {
    rs: 'rs113993960', gene: 'CFTR', name: 'F508del', kind: 'inframe',
    change: 'chr7:117,559,590, three letters deleted', protein: 'one phenylalanine missing, nothing else shifts',
    what: `Three letters out of 4,443. The protein is still made, almost intact, but it folds wrongly and the
           cell destroys it before it ever reaches the surface, so the salt-and-water channel is never there.`,
    lesson: `Deleting DNA does not always shift the reading frame. Three letters out is three letters out: the
             rest of the protein reads exactly as before. It is the most common cause of cystic fibrosis.`,
    clinvar: '7105', clinsig: 'Pathogenic (practice guideline)',
  },
  {
    rs: 'rs4988235', gene: 'MCM6', name: 'Lactase persistence', kind: 'regulatory',
    change: 'chr2:135,851,076 G→A', protein: 'none — it is 14,000 letters from the gene it controls',
    what: `The lactase gene is normally turned down after weaning, which is how mammals work. This letter sits
           in a switch inside a neighbouring gene’s intron and keeps it on for life.`,
    lesson: `The variant is not in the gene it changes. And at least four different letters, in four different
             places, in four different populations, do the same job: the same solution found four times over.`,
    cites: ['tishkoff-2007'],
  },
  {
    rs: 'rs12913832', gene: 'HERC2', name: 'Blue eyes', kind: 'regulatory',
    change: 'chr15:28,120,472 A→G', protein: 'none — it turns down a neighbouring gene, OCA2',
    what: `A switch that sets how much pigment the iris makes. Two copies of the G and the iris is nearly always
           blue; two copies of the A and it is nearly always brown.`,
    lesson: `This one letter accounts for about 69% of the variation in eye colour — an enormous effect by the
             standards of human genetics, and still not the whole story. Two blue-eyed parents can have a
             brown-eyed child, and the school textbook that says otherwise is wrong.`,
    cites: ['eiberg-2008'],
  },
  {
    rs: 'rs1805007', gene: 'MC1R', name: 'Red hair (R151C)', kind: 'missense',
    change: 'chr16:89,919,709 C→T', protein: 'Arg → Cys, 151st amino acid',
    what: `One of three common changes to the receptor that decides which pigment a hair makes. Weaken it and
           the cell makes the red-yellow pigment instead of the brown-black one.`,
    lesson: `Not recessive, not dominant: a dial. Two of the strong variants gives about a 67% chance of red
             hair, one gives about 11%. Most people carrying one have no idea.`,
  },
  {
    rs: 'rs3827760', gene: 'EDAR', name: 'Thick hair (V370A)', kind: 'missense',
    change: 'chr2:108,897,145 A→G', protein: 'Val → Ala, 370th amino acid',
    what: `A receptor used while a baby is still forming skin. This change makes it signal harder.`,
    lesson: `One letter, many effects: thicker hair, more sweat glands, shovel-shaped front teeth, different
             breast tissue. Put the human version into a mouse and the mouse grows all of it too — which is how
             anyone knows the letter is the cause and not a passenger.`,
    cites: ['kamberov-2013'],
  },
  {
    rs: 'rs671', gene: 'ALDH2', name: 'Alcohol flush', kind: 'missense',
    change: 'chr12:111,803,962 G→A', protein: 'Glu → Lys, 504th amino acid',
    what: `The enzyme that clears acetaldehyde, the thing alcohol turns into first, works in groups of four. A
           changed subunit poisons the group it joins.`,
    lesson: `One copy is nearly as bad as two, because the broken part spoils the working parts rather than
             simply going missing. “Dominant” and “recessive” are descriptions of an outcome, not a mechanism.`,
    clinvar: '18390', clinsig: 'drug response, reviewed by expert panel',
  },
  {
    rs: 'rs333', gene: 'CCR5', name: 'CCR5-Δ32', kind: 'frameshift',
    change: 'chr3:46,373,452, 32 letters deleted', protein: 'the frame moves, an early stop, no receptor on the cell surface',
    what: `Thirty-two letters out. Thirty-two is not a multiple of three, so everything after it is read in the
           wrong places, the message hits a stop early, and the truncated receptor never reaches the surface.`,
    lesson: `A broken gene that protects you: HIV uses that receptor to get in, and with two copies of the
             deletion the common form of the virus mostly cannot. Several people have been considered cured
             of HIV after a marrow transplant from a donor with two copies — and at least one after a
             transplant from a donor with none, which is how the field learned that the deletion is not the
             whole of what does the work.`,
    cites: ['saez-cirion-2024'],
  },
  {
    rs: 'rs67608943', gene: 'PCSK9', name: 'Y142X', kind: 'nonsense',
    change: 'chr1:55,046,549 C→G', protein: 'a stop at the 142nd amino acid, so no working protein from that copy',
    what: `PCSK9 destroys the receptors that clear cholesterol from the blood. Break one copy of it and the
           receptors last longer, so LDL cholesterol runs low for a whole lifetime.`,
    lesson: `Losing a gene can be good for you. Noticing this led directly to a class of cholesterol drugs that
             do on purpose what the variant does by accident. ClinVar files it as “conflicting”, because whether
             it is harmful depends entirely on which question you ask it.`,
    clinvar: '2876', clinsig: 'Conflicting classifications', cites: ['cohen-2006'],
  },
  {
    rs: 'rs1801406', gene: 'BRCA2', name: 'K1132K', kind: 'synonymous',
    change: 'chr13:32,337,751 A→G', protein: 'identical — AAA and AAG both mean lysine',
    what: `A change in the middle of BRCA2, the gene everyone has heard of, that changes nothing at all about
           the protein it makes.`,
    lesson: `An expert panel reviewed it and classified it benign, and it is common: the frequency below is a
             count of copies rather than of people, so the share of people carrying one is higher again. Most
             variants, in most genes, do nothing — including in the frightening ones.`,
    clinvar: '126010', clinsig: 'Benign, reviewed by expert panel',
  },
  {
    rs: 'rs58596362', gene: 'LMNA', name: 'Progeria (G608G)', kind: 'synonymous',
    change: 'chr1:156,138,613 C→T', protein: 'identical — GGC and GGT both mean glycine',
    what: `The protein would read the same. But the change strengthens a splice signal that the cell is not
           supposed to use, 150 letters are cut out of the message, and the lamin that holds the nucleus in
           shape comes out with a permanent greasy tail that pins it to the membrane.`,
    lesson: `“Silent” is not the same as “harmless”. This is Hutchinson–Gilford progeria. It is not inherited —
             it happens afresh, and gnomAD has no record of it in 800,000 people.`,
    clinvar: '14500', clinsig: 'Pathogenic', cites: ['eriksson-2003'],
  },
  {
    rs: 'rs1421085', gene: 'FTO', name: 'The “obesity gene”', kind: 'regulatory',
    change: 'chr16:53,767,042 T→C', protein: 'none — it sits in an intron',
    what: `The letter breaks the place where a repressor binds, which leaves a switch on in fat-cell
           precursors, which changes how those cells burn energy.`,
    lesson: `The switch is not working on FTO, the gene it sits in. It works on IRX3 and IRX5, two genes
             further along. The best-known “obesity gene” was named after the wrong gene, and the effect is
             about three kilograms in people carrying two copies.`,
    cites: ['claussnitzer-2015'],
  },
  {
    rs: 'rs17822931', gene: 'ABCC11', name: 'Dry earwax', kind: 'missense',
    change: 'chr16:48,224,287 C→T', protein: 'Gly → Arg, 180th amino acid',
    what: `The change costs the protein a sugar group it needs to survive, so the cell destroys it. The
           transporter never reaches the surface of the gland.`,
    lesson: `One letter decides wet or dry earwax, and most of whether your armpits smell. You can check your
             own in a mirror, which makes it the only variant here you can read off yourself.`,
    clinvar: '3558', clinsig: 'Benign', cites: ['yoshiura-2006'],
  },
  {
    rs: 'rs121908909', gene: 'SCN9A', name: 'No pain at all', kind: 'nonsense',
    change: 'chr2:166,277,133 C→T', protein: 'a stop at the 908th amino acid',
    what: `A sodium channel that nerves use to pass a pain signal along. With two broken copies the signal is
           never sent: no pain from burns, breaks or childbirth — and usually no sense of smell either.`,
    lesson: `The same channel read in the other direction: changes that make it too active cause attacks of
             burning pain. One gene, two opposite conditions, depending on which way the letter pushes.`,
    clinvar: '6355', clinsig: 'Pathogenic', cites: ['cox-2006'],
  },
  {
    rs: 'rs121908668', gene: 'LRP5', name: 'Bone that won’t break', kind: 'missense',
    change: 'chr11:68,357,673 G→T', protein: 'Gly → Val, 171st amino acid',
    what: `A receptor in the pathway that decides how much bone to build. This change stops an inhibitor from
           switching it off, so it keeps building.`,
    lesson: `Found in a family with no history of broken bones at all. Not every change breaks something: this
             one makes a part work harder than it was meant to.`,
    clinvar: '6280', clinsig: 'Pathogenic', cites: ['boyden-2002'],
  },
];

// Changes that are not one letter at all. The chapter closes on these, because "one letter" is the exception,
// not the rule, and the brief for this site was to say what changing a part of the structure does.
export const BIGGER = [
  {
    // 45 million, not 50: chromosome 21 is 45,090,682 letters in T2T-CHM13v2.0, the assembly chapter 1
    // already takes chromosome 1's 248 million from.
    name: 'A whole extra chromosome', scale: 'about 45 million letters, all of them normal',
    what: `Trisomy 21: three copies of chromosome 21 rather than two. Not one gene on it is misspelled. Every
           gene there is simply present one and a half times over, and the dose is what does the work.`,
    lesson: 'Dose, not spelling.',
    cites: ['t2t-2022'],
  },
  {
    // The two thresholds are the EMQN/CMGS guideline's own: "Alleles with <27 CAG repeats are classified as
    // normal" and "a result of ≥40 repeats is a 100% diagnostic of HD". The one in 400 is Kay et al. 2016's
    // own sentence, and it is ≥36 rather than a range this page would have to name, which is why the lesson
    // says 36 or more. The page stays a population statement: no onset age, no count read back at a reader.
    name: 'A stutter that grows', scale: 'CAG, repeated',
    what: `At the start of the HTT gene a three-letter sequence repeats. Up to about 26 times is unremarkable;
           at 40 and above Huntington’s disease follows. The run is unstable when it is copied, and tends to
           grow a little when it passes from a father to a child.`,
    lesson: `A count, not a letter — and one of the few places in the genome where the same change can be
             harmless in one person and not in their child. About one person in 400 carries 36 repeats or
             more — far more people than ever reach a clinic, and most never find out.`,
    careful: true,
    cites: ['losekoot-2013', 'kay-2016'],
  },
  {
    // 2 to 18 is the published range across studies, as Carpenter et al. 2017 states it. 2 to 17 was on the
    // page with nothing behind it; the counts people quote run from 2–15 to 2–20 depending on the method,
    // which is the tile's own point.
    name: 'The same gene, several times over', scale: 'anywhere from 2 to 18 copies',
    what: `The gene for the amylase in saliva, which starts breaking down starch in the mouth, comes in a
           different number of copies in different people.`,
    lesson: `A famous finding linked the count to body weight. It did not replicate, and the method used to
             count the copies turned out to be the problem: the usual assay was shown to be less accurate
             than the alternatives and to have been miscalibrated. A cautionary tale about measuring before
             concluding.`,
    cites: ['carpenter-2017', 'carpenter-2015'],
  },
  {
    name: 'Twelve thousand letters at once', scale: 'height',
    what: `The largest study of height looked at five million people and found 12,111 letters that each nudge
           it, almost all of them tiny and most of them regulatory.`,
    lesson: `This is what “genetic” looks like for most of what people care about. Together those letters
             account for about 40% of the variation in height among people of European ancestry — and only
             10–20% in other populations, because of who has been studied.`,
    cites: ['yengo-2022'],
  },
];
