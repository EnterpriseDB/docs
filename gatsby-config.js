require("dotenv").config({
  path: `.env.${process.env.NODE_ENV}`,
});
const path = require("path");
const gracefulFs = require("graceful-fs");

const algoliaTransformer = require("./src/constants/algolia-indexing.js");

const { replacePathVersion } = require("./src/constants/gatsby-utils.js");
const { readSearchProducts } = require("./src/constants/search-products.js");

const reporter = require("gatsby-cli/lib/reporter");

// monkey patch reporter.warn to avoid spam when reporting long running queries
// source: https://github.com/gatsbyjs/gatsby/discussions/30767#discussioncomment-1834382
const originalReporterWarn = reporter.warn;
reporter.warn = (text) => {
  if (
    text.includes("Query takes too long") ||
    text.includes("This query took more than 15s to run")
  ) {
    return originalReporterWarn(text.replace(/Context:.*/s, ""));
  }

  return originalReporterWarn(text);
};
// also get rid of this stupid crap
const originalError = reporter.error;
reporter.error = function (...args) {
  let text = (typeof args[0] == "string" && args[0]) || "";
  if (!text.includes("Note: The code generator has deoptimised the styling of"))
    return originalError.apply(this, args);
};

const ANSI_BLUE = "\x1b[34m";
const ANSI_GREEN = "\x1b[32m";
const ANSI_STOP = "\x1b[0m";

const isBuild = process.env.NODE_ENV === "production";
const isProduction = process.env.APP_ENV === "production";
const algoliaIndex = process.env.ALGOLIA_INDEX_NAME || "edb-docs-staging";
const algoliaAppId = process.env.ALGOLIA_APP_ID || "HXNAF5X3I8";
// The search key published in pages is a *secured* key derived at build time
// from ALGOLIA_SEARCH_ONLY_KEY and restricted to this build's index; the
// parent key itself never leaves the build environment.
const algoliaSearchKey = (() => {
  const parentKey = process.env.ALGOLIA_SEARCH_ONLY_KEY;
  if (!parentKey) {
    console.warn(
      "ALGOLIA_SEARCH_ONLY_KEY is not set; search will be disabled in this build.",
    );
    return "";
  }
  const algoliasearch = require("algoliasearch");
  return algoliasearch(algoliaAppId, parentKey).generateSecuredApiKey(
    parentKey,
    { restrictIndices: algoliaIndex },
  );
})();

/******** Sourcing *********/
const sourceFilename = isBuild ? "build-sources.json" : "dev-sources.json";
// .registry.yaml files define products for the Docusaurus build. Sourced, each
// would become a File node, and onCreateNode publishes every .yaml file.
const sourceIgnore = ["**/.registry.yaml"];
const sourceToPluginConfig = {
  bart: { name: "bart", path: "product_docs/docs/bart" },
  postgres_for_kubernetes: {
    name: "postgres_for_kubernetes",
    path: "product_docs/docs/postgres_for_kubernetes",
  },
  postgres_distributed_for_kubernetes: {
    name: "postgres_distributed_for_kubernetes",
    path: "product_docs/docs/postgres_distributed_for_kubernetes",
  },
  edb_plus: { name: "edb_plus", path: "product_docs/docs/edb_plus" },
  "edb-postgres-ai": {
    name: "edb-postgres-ai",
    path: "product_docs/docs/edb-postgres-ai",
  },
  pgaa: { name: "pgaa", path: "product_docs/docs/pgaa" },
  aidb: { name: "aidb", path: "product_docs/docs/aidb" },
  "agent-governance": {
    name: "agent-governance",
    path: "product_docs/docs/agent-governance",
  },
  "vector-plus": {
    name: "vector-plus",
    path: "product_docs/docs/vector-plus",
  },
  edb_plugin_for_cnpg: {
    name: "edb_plugin_for_cnpg",
    path: "product_docs/docs/edb_plugin_for_cnpg",
  },
  "migration-studio": {
    name: "migration-studio",
    path: "product_docs/docs/migration-studio",
  },
  efm: { name: "efm", path: "product_docs/docs/efm" },
  epas: { name: "epas", path: "product_docs/docs/epas" },
  pgd: { name: "pgd", path: "product_docs/docs/pgd" },
  pge: { name: "pge", path: "product_docs/docs/pge" },
  eprs: { name: "eprs", path: "product_docs/docs/eprs" },
  hadoop_data_adapter: {
    name: "hadoop_data_adapter",
    path: "product_docs/docs/hadoop_data_adapter",
  },
  jdbc_connector: {
    name: "jdbc_connector",
    path: "product_docs/docs/jdbc_connector",
  },
  language_pack: {
    name: "language_pack",
    path: "product_docs/docs/language_pack",
  },
  lasso: {
    name: "lasso",
    path: "product_docs/docs/lasso",
  },
  livecompare: {
    name: "livecompare",
    path: "product_docs/docs/livecompare",
  },
  migration_portal: {
    name: "migration_portal",
    path: "product_docs/docs/migration_portal",
  },
  migration_toolkit: {
    name: "migration_toolkit",
    path: "product_docs/docs/migration_toolkit",
  },
  mysql_data_adapter: {
    name: "mysql_data_adapter",
    path: "product_docs/docs/mysql_data_adapter",
  },
  mongo_data_adapter: {
    name: "mongo_data_adapter",
    path: "product_docs/docs/mongo_data_adapter",
  },
  net_connector: {
    name: "net_connector",
    path: "product_docs/docs/net_connector",
  },
  ocl_connector: {
    name: "ocl_connector",
    path: "product_docs/docs/ocl_connector",
  },
  odbc_connector: {
    name: "odbc_connector",
    path: "product_docs/docs/odbc_connector",
  },
  pem: { name: "pem", path: "product_docs/docs/pem" },
  pgbouncer: { name: "pgbouncer", path: "product_docs/docs/pgbouncer" },
  pg_extensions: {
    name: "pg_extensions",
    path: "advocacy_docs/pg_extensions",
  },
  CloudNativePG: {
    name: "CloudNativePG",
    path: "advocacy_docs/supported-open-source/cloud_native_pg",
  },
  pgpool: { name: "pgpool", path: "product_docs/docs/pgpool" },
  postgis: { name: "postgis", path: "product_docs/docs/postgis" },
  pwr: { name: "pwr", path: "product_docs/docs/pwr" },
  edbctl: { name: "edbctl", path: "product_docs/docs/edbctl" },
  "hm-operator": {
    name: "hm-operator",
    path: "product_docs/docs/hm-operator",
  },
  slony: { name: "slony", path: "product_docs/docs/slony" },
  tpa: { name: "tpa", path: "product_docs/docs/tpa" },
  tds_data_adapter: {
    name: "tds_data_adapter",
    path: "product_docs/docs/tds_data_adapter",
  },
  wait_states: {
    name: "wait_states",
    path: "advocacy_docs/pg_extensions/wait_states",
  },
  warehousepg: {
    name: "warehousepg",
    path: "product_docs/docs/warehousepg",
  },
  pxf: {
    name: "pxf",
    path: "product_docs/docs/pxf",
  },
};

const externalSourcePlugins = () => {
  const sourcePlugins = [];

  // default to full set of sources
  let sources = Object.keys(sourceToPluginConfig).reduce((result, source) => {
    result[source] = true;
    return result;
  }, {});

  if (gracefulFs.existsSync(sourceFilename)) {
    console.log(
      `${ANSI_BLUE}###### Sourcing from ${sourceFilename} #######${ANSI_STOP}`,
    );
    console.log(
      `${ANSI_GREEN}Note: ${sourceFilename} is no longer required; delete it to load the full set of docs.${ANSI_STOP}`,
    );
    sources = JSON.parse(gracefulFs.readFileSync(sourceFilename));
  }

  for (const [source, enabled] of Object.entries(sources)) {
    const config = sourceToPluginConfig[source];
    if (enabled && config) {
      sourcePlugins.push({
        resolve: "gatsby-source-filesystem",
        options: {
          name: config.name,
          path: config.path,
          ignore: sourceIgnore,
        },
      });
    }
  }

  return sourcePlugins;
};

/******** Algolia Index ********/
const indexQuery = `
{
  allMdx {
    nodes {
      frontmatter {
        title
        product
        platform
        tags
        noindex
        directoryDefaults {
          product
          platform
          noindex
        }
      }
      id
      fields {
        docType
        product
        path
        version
      }
      mdxAST
      fileAbsolutePath
    }
  }
}
`;

/********** Gatsby config *********/
module.exports = {
  pathPrefix: "/docs",
  siteMetadata: {
    title: "EDB Docs",
    baseUrl: "https://www.enterprisedb.com",
    imageUrl: "https://www.enterprisedb.com/docs/images/social.jpg",
    siteUrl: "https://www.enterprisedb.com/docs",
    algoliaIndex: algoliaIndex,
    algoliaAppId: algoliaAppId,
    algoliaSearchKey: algoliaSearchKey,
    // The index names products by registry key; the search UI maps them
    // (src/constants/search-products.js, src/hooks/use-search-products.js).
    searchProducts: readSearchProducts(__dirname),
    isDevelopment: !isBuild,
    cacheBuster: 2, // for busting gh actions cache if needed
  },
  plugins: [
    "gatsby-plugin-sass",
    "gatsby-plugin-react-helmet",
    "gatsby-transformer-sharp",
    {
      resolve: "gatsby-plugin-catch-links",
      // plugin tests this against URL.pathname; it should roughly match tests in link.js
      options: { excludePattern: /\.(?!mdx?)[\w]+$/ },
    },
    "gatsby-plugin-sharp",
    {
      resolve: "gatsby-plugin-netlify",
      options: {
        mergeLinkHeaders: false,
        mergeCachingHeaders: false,
        allPageHeaders: isProduction
          ? [
              "Vary: Accept, Accept-Encoding",
              "Netlify-Vary: header=accept|accept-encoding",
              'link: </docs/llms.txt>; rel="llms-txt"',
              "x-llms-txt: /docs/llms.txt",
            ]
          : ["X-Robots-Tag: noindex"],
        headers: {
          "/docs/pdfs/*": [
            "X-Robots-Tag: noindex",
            "X-Printshop-Directive: spiralbound",
          ],
        },
      },
    },
    {
      resolve: "gatsby-plugin-sitemap",
      options: {
        query: `
        {
          site {
            siteMetadata {
              siteUrl
            }
          }

          allMdx {
            nodes {
              fields {
                path
                mtime
              }
            }
          }

          allSitePage {
            nodes {
              path
            }
          }

          noindexPages: allMdx(filter: { frontmatter: { noindex: { eq: true } } }) {
            nodes {
              fields {
                path
              }
            }
          }
          noindexPaths: allMdx(
            filter: {
              frontmatter: { directoryDefaults: { noindex: { eq: true } } }
            }
          ) {
            nodes {
              fields {
                path
              }
            }
          }          
        }`,

        resolvePages: ({
          allSitePage: { nodes: allPages },
          allMdx: { nodes: allMdxNodes },
          noindexPaths: { nodes: noindexPathNodes },
          noindexPages: { nodes: noindexPageNodes },
        }) => {
          const knownPaths = new Set(allPages.map((p) => p.path));
          const noindexPaths = noindexPathNodes.map((n) =>
            knownPaths.has(n.fields.path)
              ? n.fields.path
              : replacePathVersion(n.fields.path),
          );
          const noindexPages = new Set(
            noindexPageNodes.map((n) =>
              knownPaths.has(n.fields.path)
                ? n.fields.path
                : replacePathVersion(n.fields.path),
            ),
          );
          const mapPathToTime = allMdxNodes.reduce((acc, node) => {
            if (knownPaths.has(node.fields.path))
              acc[node.fields.path] = { lastmod: node.fields.mtime };
            else
              acc[replacePathVersion(node.fields.path)] = {
                lastmod: node.fields.mtime,
              };
            return acc;
          }, {});

          return allPages
            .filter(
              (page) =>
                !(
                  noindexPages.has(page.path) ||
                  noindexPaths.some((path) => page.path.startsWith(path))
                ),
            )
            .map((page) => {
              return { ...page, ...mapPathToTime[page.path] };
            });
        },
        serialize: ({ path, lastmod }) => {
          return {
            url: path,
            lastmod,
          };
        },
      },
    },
    {
      resolve: `gatsby-plugin-manifest`,
      options: {
        name: "EDB Documentation",
        short_name: "EDB Docs",
        start_url: "/",
        background_color: "#EBEFF2",
        theme_color: "#EBEFF2",
        // Enables "Add to Homescreen" prompt and disables browser UI (including back button)
        // see https://developers.google.com/web/fundamentals/web-app-manifest/#display
        display: "standalone",
        icon: "static/images/favicon.png", // This path is relative to the root of the site.
        // An optional attribute which provides support for CORS check.
        // If you do not provide a crossOrigin option, it will skip CORS for manifest.
        // Any invalid keyword or empty string defaults to `anonymous`
        crossOrigin: `use-credentials`,
      },
    },
    {
      resolve: "gatsby-plugin-root-import",
      options: {
        unversioned: path.join(__dirname, "advocacy_docs"),
        versioned: path.join(__dirname, "product_docs", "docs"),
      },
    },
    {
      resolve: "gatsby-source-filesystem",
      options: {
        name: "advocacy_docs",
        path: "advocacy_docs",
        ignore: sourceIgnore,
      },
    },
    {
      resolve: "gatsby-source-filesystem",
      options: {
        name: "images",
        path: "static/images",
      },
    },
    ...externalSourcePlugins(),
    {
      resolve: "gatsby-plugin-mdx",
      options: {
        defaultLayouts: {
          default: require.resolve("./src/components/layout.js"),
        },
        lessBabel: true,
        gatsbyRemarkPlugins: [
          {
            resolve: require.resolve("./src/plugins/preserve-image-style"),
          },
          {
            resolve: "gatsby-remark-images",
            options: {
              linkImagesToOriginal: false,
              showCaptions: false,
              disableBgImage: true,
              backgroundColor: "none",
              maxWidth: 1080,
            },
          },
          {
            resolve: require.resolve("./src/plugins/preserve-image-style"),
          },
          {
            resolve: `gatsby-remark-autolink-headers`,
            options: {
              isIconAfterHeader: true,
              className: "ml-1",
            },
          },
          {
            resolve: "gatsby-remark-prismjs",
            options: {
              noInlineHighlight: true,
              aliases: {
                postgresql: "sql",
                psql: "sql",
                sh: "shell",
                "c++": "cpp",
                console: "shell-session",
                output: "none",
                terminal: "none",
              },
            },
          },
        ],
        remarkPlugins: [
          [require("./src/plugins/code-in-tables")],
          [require("./src/plugins/replacement-expression")],
          [require("./src/plugins/import-files")],
          [
            require("remark-admonitions"),
            {
              tag: "!!!",
              icons: "none",
              infima: true,
              customTypes: {
                seealso: "note",
                hint: "tip",
                interactive: "interactive",
              },
            },
          ],
        ],
      },
    },
    {
      resolve: "gatsby-plugin-react-svg",
      options: {
        rule: {
          include: /static/,
        },
      },
    },
    {
      resolve: `gatsby-plugin-google-fonts`,
      options: {
        fonts: [
          `source code pro\:400`, // you can also specify font weights and styles
        ],
        display: "swap",
      },
    },
    {
      resolve: "gatsby-plugin-google-tagmanager",
      options: {
        id: process.env.GTM_ID || void 0,
      },
    },
    process.env.FATHOM_SITE_ID && {
      resolve: "@raae/gatsby-plugin-fathom",
      options: {
        site: process.env.FATHOM_SITE_ID,
        // disable canonical coalescing for two reasons:
        // #1, we actually want data on specific version requests (e.g. /epas/13/installing vs /epas/latest/installing),
        // #2, it doesn't work properly: when navigating internally, it reports the canonical URL of the page we're coming *from*, not *to*!
        canonical: false,
        spa: "history",
        includedDomains: "www.enterprisedb.com", // don't report staging / draft / local builds
      },
    },
    {
      // This plugin must be placed last in your list of plugins to ensure that it can query all the GraphQL data
      resolve: `gatsby-plugin-algolia`,
      options: {
        appId: process.env.ALGOLIA_APP_ID,
        apiKey: process.env.ALGOLIA_API_KEY,
        indexName: algoliaIndex,
        queries: [
          {
            query: indexQuery,
            transformer: algoliaTransformer,
            indexName: algoliaIndex,
          },
        ],
        mergeSettings: true,
        settings: {
          advancedSyntax: true,
          distinct: true,
          attributeForDistinct: "pagePath",
          attributesToSnippet: ["excerpt"],
          attributesForFaceting: ["product", "type", "version", "isLatest"],
          customRanking: ["desc(isLatest)", "asc(navDepth)"],
          searchableAttributes: ["title", "excerpt", "path"],
        },
        chunkSize: 1000,
        enablePartialUpdates: false,
        skipIndexing: process.env.INDEX_ON_BUILD !== "true",
      },
    },
  ].filter((p) => !!p),
};
