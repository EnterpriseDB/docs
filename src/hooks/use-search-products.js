import { useMemo } from "react";
import { useStaticQuery, graphql } from "gatsby";
import { products } from "../constants/products";

// The search index's products (src/constants/search-products.js): its
// records name a product by registry key. Returns
//   list:        every searchable product, {key, name}, by name
//   keyFor(ref): the key for any name a page gives its product (a key, the
//                registry name, an alias), or the ref itself
//   nameOf(key): its display name
//   excluded:    the keys search leaves out (noSearch)
const useSearchProducts = () => {
  const data = useStaticQuery(graphql`
    {
      site {
        siteMetadata {
          searchProducts {
            key
            name
            noSearch
            refs
          }
        }
      }
    }
  `);
  const searchProducts = data.site.siteMetadata.searchProducts || [];
  return useMemo(() => {
    const byKey = new Map(searchProducts.map((p) => [p.key, p]));
    const byRef = new Map();
    for (const p of searchProducts)
      for (const ref of p.refs) if (!byRef.has(ref)) byRef.set(ref, p.key);
    const keyFor = (ref) => (ref ? byRef.get(ref) || ref : ref);
    const nameOf = (key) => byKey.get(key)?.name || products[key]?.name || key;
    const excluded = [
      ...new Set([
        ...searchProducts.filter((p) => p.noSearch).map((p) => p.key),
        ...Object.entries(products)
          .filter(([, { noSearch }]) => noSearch)
          .map(([id]) => id),
      ]),
    ];
    const list = searchProducts
      .filter((p) => !p.noSearch)
      .map(({ key, name }) => ({ key, name }));
    return { list, keyFor, nameOf, excluded, byKey };
  }, [searchProducts]);
};

export default useSearchProducts;
