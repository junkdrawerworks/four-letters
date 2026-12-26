// Every number on this site has a source, and the source sits under the number, not in a bibliography nobody
// opens. Chapters cite by key; test/sources.test.mjs fails if a chapter cites a key that isn't here, or if a
// key here is cited by nothing (a source that holds nothing up is a source that quietly went stale).
//
// `in` is which chapters cite it, in the order they come in. It is what sources.html groups the list by —
// the same list in one place, for a teacher building a lesson or anyone checking the piece, who otherwise
// has to walk nine chapters and copy links out of forty cards. It is written down rather than worked out,
// because nothing in a browser can read the chapters' source; test/sources.test.mjs compares it against
// what the files really cite and says what to set when they disagree, the way sw.js's fingerprint does.

export const SOURCES = {
  'watson-crick-1953': {
    what: 'Watson & Crick, “Molecular Structure of Nucleic Acids”, Nature 171, 737–738 (1953)',
    url: 'https://www.nature.com/articles/171737a0',
    in: ['thread'],
  },
  'franklin-gosling-1953': {
    what: 'Franklin & Gosling, “Molecular Configuration in Sodium Thymonucleate”, Nature 171, 740–741 (1953)',
    url: 'https://www.nature.com/articles/171740a0',
    in: ['thread'],
  },
  // The 1953 paper gives two hydrogen bonds for every pair, in so many words: “purine position 1 to
  // pyrimidine position 1; purine position 6 to pyrimidine position 6”. The third bond of C–G was proposed
  // three years later, and the last stop's button is built around it, so it carries its own paper.
  'pauling-corey-1956': {
    what: 'Pauling & Corey, “Specific hydrogen-bond formation between pyrimidines and purines in deoxyribonucleic acids”, Archives of Biochemistry and Biophysics 65, 164–181 (1956) — where the third bond of C–G was first proposed',
    url: 'https://doi.org/10.1016/0003-9861(56)90185-0',
    in: ['thread'],
  },
  // And the same for the turn. The 1953 paper says ten letters, not ten and a half: “the structure repeats
  // after 10 residues on each chain, that is, after 34 A”. Ten and a half is the modern figure, measured in
  // water rather than in a dried fibre, and it is these two papers that bracket it.
  'wang-1979': {
    what: 'Wang, “Helical repeat of DNA in solution”, PNAS 76, 200–203 (1979) — 10.4 base pairs per turn',
    url: 'https://doi.org/10.1073/pnas.76.1.200',
    in: ['thread'],
  },
  'rhodes-klug-1980': {
    what: 'Rhodes & Klug, “Helical periodicity of DNA determined by enzyme digestion”, Nature 286, 573–578 (1980) — 10.6 ± 0.1 base pairs per turn',
    url: 'https://www.nature.com/articles/286573a0',
    in: ['thread'],
  },
  'nhgri-chromosomes': {
    what: 'National Human Genome Research Institute, Chromosomes fact sheet — “if all the DNA molecules in a single human cell were unwound from their histones and placed end-to-end, they would stretch 6 feet”',
    url: 'https://www.genome.gov/about-genomics/fact-sheets/Chromosomes-Fact-Sheet',
    in: ['thread'],
  },
  'bianconi-2013': {
    what: 'Bianconi et al., “An estimation of the number of cells in the human body”, Annals of Human Biology 40, 463–471 (2013) — 3.72 × 10¹³',
    url: 'https://doi.org/10.3109/03014460.2013.807878',
    in: ['thread'],
  },
  'bionumbers-nucleus': {
    what: 'BioNumbers BNID 109953, diameter of a typical mammalian nucleus, 5–10 μm — the Harvard-curated database of measured biological quantities',
    url: 'https://bionumbers.hms.harvard.edu/bionumber.aspx?id=109953',
    in: ['thread'],
  },
  'jaiswal-2023': {
    what: 'Jaiswal, Sharma & Munsif, “Cellular diameter in desquamated cells of smokeless tobacco users”, Asian Journal of Medical Sciences 14(4) (2023) — buccal cells measured under a microscope, mean 49.51 ± 7.31 μm in the participants with no tobacco habit and no oral lesion',
    url: 'https://www.nepjol.info/index.php/AJMS/article/view/50069',
    in: ['thread'],
  },
  't2t-2022': {
    what: 'Nurk et al., “The complete sequence of a human genome”, Science 376, 44–53 (2022)',
    url: 'https://www.science.org/doi/10.1126/science.abj6987',
    in: ['thread', 'one-letter', 'not-just-us'],
  },
  'luger-1997': {
    what: 'Luger et al., “Crystal structure of the nucleosome core particle at 2.8 Å resolution”, Nature 389, 251–260 (1997)',
    url: 'https://www.nature.com/articles/38444',
    in: ['thread'],
  },
  'richmond-davey-2003': {
    what: 'Richmond & Davey, “The structure of DNA in the nucleosome core”, Nature 423, 145–150 (2003)',
    url: 'https://pubmed.ncbi.nlm.nih.gov/12736678/',
    in: ['thread'],
  },
  'gnomad-v4': {
    what: 'Chen et al., “A genomic mutational constraint map using variation in 76,156 human genomes”, Nature 625, 92–100 (2024) — the gnomAD v4 release',
    url: 'https://doi.org/10.1038/s41586-023-06045-0',
    in: ['one-letter'],
  },
  'eriksson-2003': {
    what: 'Eriksson et al., “Recurrent de novo point mutations in lamin A cause Hutchinson–Gilford progeria syndrome”, Nature 423, 293–298 (2003)',
    url: 'https://doi.org/10.1038/nature01629',
    in: ['one-letter'],
  },
  'losekoot-2013': {
    what: 'Losekoot et al., “EMQN/CMGS best practice guidelines for the molecular genetic testing of Huntington disease”, European Journal of Human Genetics 21, 480–486 (2013) — “Alleles with <27 CAG repeats are classified as normal”, and “a result of ≥40 repeats is a 100% diagnostic of HD”',
    url: 'https://doi.org/10.1038/ejhg.2012.200',
    in: ['one-letter'],
  },
  'kay-2016': {
    what: 'Kay et al., “Huntington disease reduced penetrance alleles occur at high frequency in the general population”, Neurology 87, 282–288 (2016) — 18 of 7,315 people, “approximately 1 in 400 individuals from the general population”',
    url: 'https://doi.org/10.1212/WNL.0000000000002858',
    in: ['one-letter'],
  },
  'carpenter-2015': {
    what: 'Carpenter et al., “Obesity, starch digestion and amylase: association between copy number variants at human salivary (AMY1) and pancreatic (AMY2) amylase genes”, Human Molecular Genetics 24, 3472–3480 (2015) — the paper that showed the qPCR assay used to count AMY1 copies was less accurate than the alternatives and had been miscalibrated',
    url: 'https://doi.org/10.1093/hmg/ddv098',
    in: ['one-letter'],
  },
  'carpenter-2017': {
    what: 'Carpenter, Mitchell & Armour, “Copy number variation of human AMY1 is a minor contributor to variation in salivary amylase expression and activity”, Human Genomics 11, 2 (2017) — “The CNV at AMY1 has an observed range of 2–18 copies per person”',
    url: 'https://doi.org/10.1186/s40246-017-0097-3',
    in: ['one-letter'],
  },
  'kamberov-2013': {
    what: 'Kamberov et al., “Modeling recent human evolution in mice by expression of a selected EDAR variant”, Cell 152, 691–702 (2013)',
    url: 'https://doi.org/10.1016/j.cell.2013.01.016',
    in: ['one-letter'],
  },
  'claussnitzer-2015': {
    what: 'Claussnitzer et al., “FTO obesity variant circuitry and adipocyte browning in humans”, New England Journal of Medicine 373, 895–907 (2015)',
    url: 'https://doi.org/10.1056/NEJMoa1502214',
    in: ['one-letter'],
  },
  'cox-2006': {
    what: 'Cox et al., “An SCN9A channelopathy causes congenital inability to experience pain”, Nature 444, 894–898 (2006)',
    url: 'https://doi.org/10.1038/nature05413',
    in: ['one-letter'],
  },
  'yoshiura-2006': {
    what: 'Yoshiura et al., “A SNP in the ABCC11 gene is the determinant of human earwax type”, Nature Genetics 38, 324–330 (2006)',
    url: 'https://doi.org/10.1038/ng1733',
    in: ['one-letter'],
  },
  'yengo-2022': {
    what: 'Yengo et al., “A saturated map of common genetic variants associated with human height”, Nature 610, 704–712 (2022)',
    url: 'https://doi.org/10.1038/s41586-022-05275-y',
    in: ['one-letter', 'a-face'],
  },
  'tishkoff-2007': {
    what: 'Tishkoff et al., “Convergent adaptation of human lactase persistence in Africa and Europe”, Nature Genetics 39, 31–40 (2007)',
    url: 'https://doi.org/10.1038/ng1946',
    in: ['one-letter'],
  },
  'eiberg-2008': {
    what: 'Eiberg et al., “Blue eye color in humans may be caused by a perfectly associated founder mutation in a regulatory element located within the HERC2 gene”, Human Genetics 123, 177–187 (2008)',
    url: 'https://doi.org/10.1007/s00439-007-0460-x',
    in: ['one-letter'],
  },
  'saez-cirion-2024': {
    what: 'Sáez-Cirión et al., “Sustained HIV remission after allogeneic hematopoietic stem cell transplantation with wild-type CCR5 donor cells”, Nature Medicine 30, 3544–3554 (2024) — the case with a donor carrying no copy of the deletion, and in its first line the earlier cures with donors carrying two',
    url: 'https://doi.org/10.1038/s41591-024-03277-z',
    in: ['one-letter'],
  },
  'cohen-2006': {
    what: 'Cohen et al., “Sequence variations in PCSK9, low LDL, and protection against coronary heart disease”, New England Journal of Medicine 354, 1264–1272 (2006)',
    url: 'https://doi.org/10.1056/NEJMoa054013',
    in: ['one-letter'],
  },
  'boyden-2002': {
    what: 'Boyden et al., “High bone density due to a mutation in LDL-receptor-related protein 5”, New England Journal of Medicine 346, 1513–1521 (2002)',
    url: 'https://doi.org/10.1056/NEJMoa013444',
    in: ['one-letter'],
  },
  'ensembl-compara': {
    what: 'Herrero et al., “Ensembl comparative genomics resources”, Database 2016, baw053 — the pairwise whole-genome alignments read here',
    url: 'https://doi.org/10.1093/database/baw053',
    in: ['not-just-us'],
  },
  'iflscience-banana': {
    what: 'Katie Spalding, “Do We Really Share 60 Percent Of Our DNA With A Banana?”, IFLScience, 28 May 2025 — the trace back to the unpublished 2013 comparison, quoting the geneticist who ran it: about 7,000 matches, and “the average similarity between proteins” “about 40 percent”. There is no paper to cite, which is the point of the card',
    url: 'https://www.iflscience.com/do-we-really-share-60-percent-of-our-dna-with-a-banana-79391',
    in: ['not-just-us'],
  },
  'dhont-2012': {
    what: 'D’Hont et al., “The banana (Musa acuminata) genome and the evolution of monocotyledonous plants”, Nature 488, 213–217 (2012) — 36,542 protein-coding gene models',
    url: 'https://doi.org/10.1038/nature11241',
    in: ['not-just-us'],
  },
  'ibarra-laclette-2013': {
    what: 'Ibarra-Laclette et al., “Architecture and evolution of a minute plant genome”, Nature 498, 94–98 (2013) — the bladderwort genome “accommodates about 28,500 genes”',
    url: 'https://doi.org/10.1038/nature12132',
    in: ['not-just-us'],
  },
  'ncbi-refseq-counts': {
    what: 'NCBI RefSeq annotations, read 25 December 2026: Drosophila melanogaster GCF_000001215.4 (FlyBase Release 6.54), 13,962 protein-coding genes, and Escherichia coli K-12 MG1655 GCF_000005845.2, 4,290',
    url: 'https://www.ncbi.nlm.nih.gov/datasets/genome/GCF_000001215.4/',
    in: ['not-just-us'],
  },
  'oma-2021': {
    what: 'Altenhoff et al., “OMA orthology in 2021”, Nucleic Acids Research 49, D373–D379 (2021)',
    url: 'https://doi.org/10.1093/nar/gkaa1007',
    in: ['not-just-us'],
  },
  'iasi-2024': {
    what: 'Iasi et al., “Neanderthal ancestry through time: insights from genomes of ancient and present-day humans”, Science 386, eadq3010 (2024)',
    url: 'https://doi.org/10.1126/science.adq3010',
    in: ['not-just-us'],
  },
  'ncbi-codes': {
    what: 'NCBI, The Genetic Codes — the standard code and twenty-six documented variants, tables 1–6, 9–16 and 21–33',
    url: 'https://www.ncbi.nlm.nih.gov/Taxonomy/Utils/wprintgc.cgi',
    in: ['not-just-us'],
  },
  'kew-cvalues': {
    what: 'Plant DNA C-values Database, Royal Botanic Gardens Kew — the 1C amount behind the onion',
    url: 'https://cvalues.science.kew.org/',
    in: ['not-just-us'],
  },
  'animal-genome-size': {
    what: 'Gregory, T.R. (2026), Animal Genome Size Database, Release 2.0 — the C-values behind the chicken, the elephant and the grasshopper, read 26 December 2026',
    url: 'https://genomesize.com/',
    in: ['not-just-us'],
  },
  'fernandez-2024': {
    what: 'Fernández et al., “A 160 Gbp fork fern genome shatters size record for eukaryotes”, iScience 27, 109889 (2024)',
    url: 'https://doi.org/10.1016/j.isci.2024.109889',
    in: ['not-just-us'],
  },
  'nist-8351': {
    what: 'Butler et al., “DNA Mixture Interpretation: A NIST Scientific Foundation Review”, NISTIR 8351 (December 2024)',
    url: 'https://doi.org/10.6028/NIST.IR.8351',
    in: ['a-hair'],
  },
  'kapp-2026': {
    what: 'Kapp et al., “Rootless hair as a reliable source of forensic genetic information”, Genome Biology 27, 104 (2026)',
    url: 'https://doi.org/10.1186/s13059-026-03981-8',
    in: ['a-hair'],
  },
  'allentoft-2012': {
    what: 'Allentoft et al., “The half-life of DNA in bone: measuring decay kinetics in 158 dated fossils”, Proceedings of the Royal Society B 279, 4724–4733 (2012)',
    url: 'https://doi.org/10.1098/rspb.2012.1745',
    in: ['a-hair'],
  },
  'grisedale-2018': {
    what: 'Grisedale et al., “Successful nuclear DNA profiling of rootless hair shafts: a novel approach”, International Journal of Legal Medicine 132, 107–115 (2018)',
    url: 'https://doi.org/10.1007/s00414-017-1698-z',
    in: ['a-hair'],
  },
  'doj-mtdna-2022': {
    what: 'US Department of Justice, Uniform Language for Testimony and Reports for Forensic Mitochondrial DNA Examinations (effective December 2022)',
    url: 'https://www.justice.gov/olp/page/file/1095966/download',
    in: ['a-hair'],
  },
  'vanoorschot-1997': {
    what: 'van Oorschot & Jones, “DNA fingerprints from fingerprints”, Nature 387, 767 (1997) — the paper that found DNA on handled objects, and noticed it transferring in the same breath',
    url: 'https://doi.org/10.1038/42838',
    in: ['a-hair'],
  },
  'anderson-frontline': {
    what: 'Katie Worth, “Framed for Murder By His Own DNA”, FRONTLINE and The Marshall Project, 19 April 2018 — the Lukis Anderson case',
    url: 'https://www.pbs.org/wgbh/frontline/article/framed-for-murder-by-his-own-dna/',
    in: ['a-hair'],
  },
  'pinhasi-2015': {
    what: 'Pinhasi et al., “Optimal ancient DNA yields from the inner ear part of the human petrous bone”, PLoS ONE 10(6), e0129102 (2015)',
    url: 'https://doi.org/10.1371/journal.pone.0129102',
    in: ['a-hair'],
  },
  'hirisplex-manual': {
    what: 'HIrisPlex-S User Manual v2.0, Erasmus MC Department of Genetic Identification — the system’s own reported accuracy, including the intermediate eye row',
    url: 'https://hirisplex.erasmusmc.nl/pdf/hirisplex.erasmusmc.nl.pdf',
    in: ['a-face'],
  },
  'spritz-nij': {
    what: 'Spritz, “Genetic Analysis of Facial Shape and Appearance”, final technical report to the US National Institute of Justice, document 311660',
    url: 'https://www.ojp.gov/pdffiles1/nij/grants/311660.pdf',
    in: ['a-face'],
  },
  'hallgrimsson-2014': {
    what: 'Hallgrímsson et al., “Let’s face it — complex traits are just not that simple”, PLoS Genetics 10(11), e1004724 (2014)',
    url: 'https://doi.org/10.1371/journal.pgen.1004724',
    in: ['a-face'],
  },
  'erlich-2017': {
    what: 'Erlich, “Major flaws in ‘Identification of individuals by trait prediction using whole-genome sequencing data’”, bioRxiv 185330 (2017)',
    url: 'https://doi.org/10.1101/185330',
    in: ['a-face'],
  },
  'eff-2024': {
    what: 'Electronic Frontier Foundation, “Cops running DNA-manufactured faces through face recognition”, 22 March 2024',
    url: 'https://www.eff.org/deeplinks/2024/03/cops-running-dna-manufactured-faces-through-face-recognition-tornado-bad-ideas',
    in: ['a-face'],
  },
  'edmonton-2022': {
    what: 'CBC News, “Edmonton police issue apology for controversial use of DNA phenotyping”, 6 October 2022',
    url: 'https://www.cbc.ca/news/canada/edmonton/edmonton-police-issue-apology-for-controversial-use-of-dna-phenotyping-1.6608457',
    in: ['a-face'],
  },
  'intercept-2025': {
    what: 'The Intercept, “Police are using DNA to generate suspects’ faces”, 2 February 2025 — on how the composites that get published are chosen',
    url: 'https://theintercept.com/2025/02/02/forensic-dna-phenotyping-parabon-nanolabs-police/',
    in: ['a-face'],
  },
  'pospiech-2018': {
    what: 'Pośpiech et al., “Towards broadening forensic DNA phenotyping beyond pigmentation: improving the prediction of head hair shape from DNA”, Forensic Science International: Genetics 37, 241–251 (2018)',
    url: 'https://doi.org/10.1016/j.fsigen.2018.08.017',
    in: ['a-face'],
  },
  'kuklabartoszek-2019': {
    what: 'Kukla-Bartoszek et al., “DNA-based predictive models for the presence of freckles”, Forensic Science International: Genetics 42, 252–259 (2019) — 113 variants in 960 people; “a simplified binomial 12-variable model predicts the presence of ephelides with cross-validated AUC = 0.752”',
    url: 'https://doi.org/10.1016/j.fsigen.2019.07.012',
    in: ['a-face'],
  },
  'yengo-2018': {
    what: 'Yengo et al., “Meta-analysis of genome-wide association studies for height and body mass index in ~700,000 individuals of European ancestry”, Human Molecular Genetics 27, 3641–3649 (2018) — the genome-wide significant SNPs explain “∼6.0% of the variance of BMI in an independent sample”',
    url: 'https://doi.org/10.1093/hmg/ddy271',
    in: ['a-face'],
  },
  'cuellar-partida-2021': {
    what: 'Cuellar-Partida et al., “Genome-wide association study identifies 48 common genetic variants associated with handedness”, Nature Human Behaviour 5, 59–70 (2021) — the variance explained by SNPs on the liability scale was 3.45% by LD score regression and 5.87% by REML, a disparity the paper draws attention to itself',
    url: 'https://doi.org/10.1038/s41562-020-00956-y',
    in: ['a-face'],
  },
  'gisladottir-2023': {
    what: 'Gísladóttir et al., “Sequence variants affecting voice pitch in humans”, Science Advances 9, eabq2969 (2023) — “the highest h²-SNP for voice pitch was 17% (in reading; 95% CI, 9 to 24%)”',
    url: 'https://doi.org/10.1126/sciadv.abq2969',
    in: ['a-face'],
  },
  'horvath-clock': {
    what: 'Horvath & Raj, “DNA methylation-based biomarkers and the epigenetic clock theory of ageing”, Nature Reviews Genetics 19, 371–384 (2018)',
    url: 'https://doi.org/10.1038/s41576-018-0004-3',
    in: ['a-face'],
  },
  'thednageek-2026': {
    what: 'Leah Larkin, “Autosomal DNA database sizes”, The DNA Geek, 14 March 2026 — figures collected from the companies themselves, except GEDmatch’s, which the post projects from its earlier growth',
    url: 'https://thednageek.com/database-sizes-march-2026/',
    in: ['match-list', 'your-own'],
  },
  'yougov-2025': {
    what: 'YouGov, “What Americans think about at-home DNA tests”, poll of 1,164 US adults, 3–9 January 2025 — 21% say they have taken one',
    url: 'https://yougov.com/en-us/articles/51527-what-americans-think-about-home-dna-tests-poll',
    in: ['your-own'],
  },
  'guerrini-2022': {
    what: 'Guerrini et al., “Family secrets: experiences and outcomes of participating in direct-to-consumer genetic relative-finder services”, American Journal of Human Genetics 109(3), 486–497 (2022)',
    url: 'https://doi.org/10.1016/j.ajhg.2022.01.013',
    in: ['your-own'],
  },
  'ancestry-regions-2026': {
    what: 'Ancestry, “Ethnicity estimate map and FAQ” and the 2026 origins update — the reference panel and region counts behind an estimate',
    url: 'https://www.ancestry.com/c/dna/ethnicity-map-faq',
    in: ['your-own'],
  },
  'myheritage-360': {
    what: 'MyHeritage DNA 360°, technology page — 30× whole-genome sequencing, and the company’s own account of what an array misses',
    url: 'https://www.myheritage.com/dna360/technology/',
    in: ['your-own'],
  },
  'ftdna-ngs': {
    what: 'FamilyTreeDNA help centre, on the move of Family Finder from a genotyping array to targeted sequencing in March 2026',
    url: 'https://help.familytreedna.com/hc/en-us/articles/15269010238991',
    in: ['your-own'],
  },
  '23andme-privacy': {
    what: '23andMe privacy statement — what is kept after an account is deleted, and what research already done cannot be undone',
    url: 'https://www.23andme.org/legal/privacy/full-version/',
    in: ['your-own'],
  },
  'ddp-2025': {
    what: 'DNA Doe Project, 2025 annual report — 19 identifications, an average of 27 years unidentified',
    url: 'https://dnadoeproject.org/wp-content/uploads/2026/09/2025-DNA-Doe-Project-Annual-Report-4.pdf',
    in: ['your-own'],
  },
  'bherer-2017': {
    what: 'Bhérer, Campbell & Auton, “Refined genetic maps reveal sexual dimorphism in human meiotic recombination”, Nature Communications 8, 14994 (2017)',
    url: 'https://doi.org/10.1038/ncomms14994',
    in: ['half-of-each', 'match-list'],
  },
  'palsson-2025': {
    what: 'Pálsson et al., “Complete human recombination maps”, Nature 639, 700–707 (2025)',
    url: 'https://doi.org/10.1038/s41586-024-08450-5',
    in: ['half-of-each'],
  },
  'erlich-2018': {
    what: 'Erlich et al., “Identity inference of genomic data using long-range familial searches”, Science 362, 690–694 (2018)',
    url: 'https://doi.org/10.1126/science.aau4832',
    in: ['match-list', 'your-own'],
  },
  'kohberger-order-2025': {
    what: 'State v. Kohberger, Idaho district court order on the motion to suppress genetic information, 19 February 2025 — a court’s own account of every step of the method',
    url: 'https://coi.isc.idaho.gov/docs/CR01-24-31665/2025/021925-Order-Defendants-Motion-Suppress-Genetic-Information.pdf',
    in: ['match-list'],
  },
  'zang-2024': {
    what: 'Zang et al., “Evaluation of Four Forensic Investigative Genetic Genealogy Analysis Approaches with Decreased Numbers of SNPs and Increased Genotyping Errors”, Genes 15, 1329 (2024) — “a notable increase in error rates (up to 0.070) ... when the amount of input DNA decreased to 0.1 ng”, and errors told on the segment-based methods “especially when they exceeded 1%”',
    url: 'https://doi.org/10.3390/genes15101329',
    in: ['match-list'],
  },
  'doj-fgg-2019': {
    what: 'US Department of Justice, Interim Policy on Forensic Genetic Genealogical DNA Analysis and Searching (2019)',
    url: 'https://www.justice.gov/olp/page/file/1204386/download',
    in: ['match-list'],
  },
  'gedmatch-privacy': {
    what: 'GEDmatch, Privacy and Security — the four settings and what each one permits',
    url: 'https://www.gedmatch.com/privacy-security/',
    in: ['match-list', 'your-own'],
  },
  'ftdna-privacy': {
    what: 'FamilyTreeDNA Privacy Statement, effective 29 July 2025 — information is viewable through a Law Enforcement Account only if “You have opted in to Matching” and “You have opted in to Investigative Genetic Genealogy Matching”',
    url: 'https://www.familytreedna.com/legal/privacy-statement',
    in: ['match-list', 'your-own'],
  },
  'ftdna-2019-optout': {
    what: 'FamilyTreeDNA press release, 11 April 2019 — Bennett Greenspan, President and Founder: “99% of our customers have chosen to remain in our database after being given the option to opt-out of law enforcement (LE) matching”',
    url: 'https://www.prnewswire.com/news-releases/familytreedna-helps-identify-two-victims-from-the-texas-killing-fields-300831199.html',
    in: ['match-list'],
  },
  'ftdna-iggm': {
    what: 'FamilyTreeDNA help centre, “Investigative Genetic Genealogy Matching (IGGM) Introduction” — “Participation in IGGM is entirely voluntary”, and its companion article opts a kit in by switching a toggle on in Account Settings',
    url: 'https://help.familytreedna.com/hc/en-us/articles/4413980253967-Investigative-Genetic-Genealogy-Matching-IGGM-Introduction',
    in: ['match-list', 'your-own'],
  },
  'ancestry-le': {
    what: 'Ancestry, Privacy Center — “Law enforcement, or anyone working on their behalf, cannot use Ancestry’s DNA tools, family trees, record collections, or any part of our platform”',
    url: 'https://www.ancestry.com/c/privacy-center',
    in: ['match-list'],
  },
  'shared-cm-v4': {
    what: 'Bettinger, The Shared cM Project, Version 4.0 (March 2020) — 59,714 submitted comparisons between people with known relationships, of which 55,418 fall in the 48 relationships it analyses',
    url: 'https://thegeneticgenealogist.com/wp-content/uploads/2020/03/Shared-cM-Project-Version-4.pdf',
    in: ['half-of-each', 'match-list', 'your-own'],
  },
  'henn-2012': {
    what: 'Henn et al., “Cryptic distant relatives are common in both isolated and cosmopolitan genetic samples”, PLoS ONE 7(4), e34267 (2012)',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3317976/',
    in: ['half-of-each'],
  },
  'coop-2013': {
    what: 'Coop, “How much of your genome do you inherit from a particular ancestor?” (2013)',
    url: 'https://gcbias.org/2013/11/04/how-much-of-your-genome-do-you-inherit-from-a-particular-ancestor/',
    in: ['half-of-each'],
  },
  'soares-2009': {
    what: 'Soares et al., “Correcting for purifying selection: an improved human mitochondrial molecular clock”, American Journal of Human Genetics 84, 740–759 (2009)',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC2694979/',
    in: ['half-of-each'],
  },
  'poznik-2016': {
    what: 'Poznik et al., “Punctuated bursts in human male demography inferred from 1,244 worldwide Y-chromosome sequences”, Nature Genetics 48, 593–599 (2016)',
    url: 'https://doi.org/10.1038/ng.3559',
    in: ['half-of-each'],
  },
  'ou-2017': {
    what: 'Ou et al., “ChromEMT: Visualizing 3D chromatin structure and compaction in interphase and mitotic cells”, Science 357, eaag0025 (2017)',
    url: 'https://www.science.org/doi/10.1126/science.aag0025',
    in: ['thread'],
  },
};

// <p class="src">…</p> under a fact, or an inline marker after one.
export function cite(...keys) {
  const parts = keys.map(key => {
    const s = SOURCES[key];
    if (!s) throw new Error(`cited a source that doesn't exist: ${key}`);
    return `<a href="${s.url}" target="_blank" rel="noopener">${s.what}</a>`;
  });
  return `<p class="src">${parts.join(' · ')}</p>`;
}
