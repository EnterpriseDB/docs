// The products the search index names, read from the content's
// .registry.yaml files at build time (gatsby-config.js puts them in
// siteMetadata.searchProducts).
//
// The search index is written by the Docusaurus build's indexer
// (docs-build-docusaurus, scripts/search-index.mjs), which names a page's
// product by its registry key: "pg_squeeze", "cloud-service". This site's
// search UI used to see the page's own `product:` frontmatter there ("PG
// Squeeze", "EDB Postgres AI Cloud Service"), and src/constants/products.js
// knows neither key. So the UI maps both ways through this list: a key to its
// name, for labels, and any name a page may give its product (the key, the
// name, an alias) to the key, for scoping a search to the page's product.
//
// A definition's key is its own `key:` (a nested product), else its
// directory's name, as docs-build-docusaurus's lib/registry.mjs decides.
const fs = require("fs");
const path = require("path");
const fg = require("fast-glob");
const yaml = require("js-yaml");

const parse = yaml.safeLoad || yaml.load;

function readSearchProducts(root) {
  const files = fg.sync(
    ["product_docs/docs/**/.registry.yaml", "advocacy_docs/**/.registry.yaml"],
    {
      cwd: root,
      dot: true,
      ignore: ["**/node_modules/**"],
    },
  );
  const products = new Map();
  for (const file of files.sort()) {
    let def;
    try {
      def =
        parse(fs.readFileSync(path.join(root, file), "utf8"), {
          schema: yaml.JSON_SCHEMA,
        }) || {};
    } catch (error) {
      console.warn(`search products: couldn't read ${file}: ${error.message}`);
      continue;
    }
    const key = def.key || path.basename(path.dirname(file));
    // A product split across content roots has one definition; take the first.
    if (products.has(key)) continue;
    const name = (def.names && def.names.name) || key;
    const refs = new Set([
      key,
      name,
      ...(def.aliases || []),
      ...(def.alternateNames || []).map((a) => a && a.name).filter(Boolean),
    ]);
    products.set(key, {
      key,
      name,
      noSearch: Boolean(def.noSearch),
      refs: [...refs],
    });
  }
  return [...products.values()].sort((a, b) => a.name.localeCompare(b.name));
}

module.exports = { readSearchProducts };
