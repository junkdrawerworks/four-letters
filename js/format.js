// How numbers are written on the page. Every figure a reader sees goes through commas().
//
// A bare n.toLocaleString() follows the reader's browser, not the page. The page is in English and nothing
// else, so on a German browser the same number came out "2.613 cM" in chapter 6 and "2,613 cM" in chapter 9,
// where chapter 9 happened to name a locale and the other eight chapters did not. One locale, named here.
const LOCALE = 'en-GB';

// opts is Intl.NumberFormat's, for the two places that want a decimal (nanograms, millions of years).
export const commas = (n, opts) => n.toLocaleString(LOCALE, opts);
