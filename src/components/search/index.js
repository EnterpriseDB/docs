import React, {
  useMemo,
  useState,
  useLayoutEffect,
  useCallback,
  useRef,
  useEffect,
} from "react";
import {
  InstantSearchSSRProvider,
  InstantSearch,
  Configure,
  useSearchBox,
  useInstantSearch,
} from "react-instantsearch";
import Icon, { iconNames } from "../icon/";
import { SlashIndicator, ClearButton, SearchPane } from "./formComps";
import { trackSearchPageview, trackSearchEvent } from "./analytics";
import useSiteMetadata from "../../hooks/use-sitemetadata";
import useSearchClient from "../../hooks/use-search-client";
import useSearchProducts from "../../hooks/use-search-products";
import { Dropdown, DropdownButton } from "react-bootstrap";
// loaded client-side for use by Algolia
import aa from "search-insights"; // eslint-disable-line no-unused-vars

const useClickOutside = (ref, handler, events) => {
  if (!events) events = [`mousedown`, `touchstart`];
  const detectClickOutside = useCallback(
    (event) => !ref.current.contains(event.target) && handler(),
    [handler, ref],
  );
  useLayoutEffect(() => {
    for (const event of events)
      document.addEventListener(event, detectClickOutside);
    return () => {
      for (const event of events)
        document.removeEventListener(event, detectClickOutside);
    };
  }, [detectClickOutside, events]);
};

const Search = ({ searchProduct, onSearchProductChange }) => {
  const { clear, refine } = useSearchBox();
  const { results, status } = useInstantSearch();
  const searchBarRef = useRef(null);
  const [focus, setFocus] = useState(false);
  const inputRef = useRef(null);
  const searchContentRef = useRef(null);
  const [arrowIndex, setArrowIndex] = useState(0);
  const [inputValue, setInputValue] = useState("");
  // searchProduct is a registry key, as the index names products.
  const { list: searchProducts, nameOf } = useSearchProducts();
  const context = searchProduct ? " " + nameOf(searchProduct) : "";

  // Establish the "docs-searchbar" UTM the first time the user interacts with
  // the search bar (typing or changing the product filter), and only once.
  const hasInteracted = useRef(false);
  const trackFirstInteraction = useCallback(() => {
    if (hasInteracted.current) return;
    hasInteracted.current = true;
    trackSearchPageview("docs-searchbar");
  }, []);

  // Report when a settled search either displays results or finds none. Keyed
  // on query + hit count so we report each distinct result set only once.
  const lastResultKey = useRef(null);
  useEffect(() => {
    if (status !== "idle" || !results || !results.query) return;
    const key = `${results.query}:${results.nbHits}`;
    if (lastResultKey.current === key) return;
    lastResultKey.current = key;
    trackSearchEvent(
      results.nbHits > 0 ? "searchResultsDisplayed" : "noSearchResults",
    );
  }, [results, status]);

  // allow typing ahead of search loading
  useEffect(() => {
    setInputValue(inputRef.current?.value || "");
    setFocus(
      inputRef.current && inputRef.current.id === document.activeElement?.id,
    );
    if (inputRef.current?.value) refine(inputRef.current.value);
  }, [refine]);

  const onClear = useCallback(() => {
    setInputValue("");
    clear();
  }, [clear]);

  const onInputChange = useCallback(
    (e) => {
      let newValue = e.currentTarget.value;
      trackFirstInteraction();
      // Changing a query that was already non-empty is a refinement; the very
      // first character typed is the initial search, not a refinement.
      if (inputValue.length > 0 && newValue.length > 0)
        trackSearchEvent("searchRefined");
      setInputValue(newValue);
      refine(newValue);
    },
    [refine, inputValue, trackFirstInteraction],
  );

  const onProductChange = useCallback(
    (...args) => {
      trackFirstInteraction();
      onSearchProductChange(...args);
    },
    [onSearchProductChange, trackFirstInteraction],
  );

  const close = useCallback(() => {
    setFocus(false);
    setArrowIndex(0);
  }, []);

  const moveArrowIndex = useCallback(
    (key) => {
      const dropdownItems = searchContentRef.current
        .querySelector(".search-pane")
        .querySelectorAll(".dropdown-item");
      let nextIndex = arrowIndex;
      if (key === "ArrowDown") {
        nextIndex = Math.min(arrowIndex + 1, dropdownItems.length - 1);
      }
      if (key === "ArrowUp") {
        nextIndex = Math.max(arrowIndex - 1, 0);
      }
      setArrowIndex(nextIndex);
      if (nextIndex === dropdownItems.length - 1) {
        searchContentRef.current.scrollTop =
          searchContentRef.current.scrollHeight;
      } else if (dropdownItems[nextIndex]) {
        dropdownItems[nextIndex].scrollIntoView({ block: "nearest" });
      }
    },
    [searchContentRef, arrowIndex, setArrowIndex],
  );

  const searchKeyboardShortcuts = useCallback(
    (e) => {
      const inputFocused = inputRef.current.id === document.activeElement.id;

      if (e.key === "/" && !inputFocused) {
        inputRef.current.focus();
        e.preventDefault();
      }

      if (inputFocused) {
        switch (e.key) {
          case "Escape":
            inputRef.current.blur();
            close();
            e.preventDefault();
            break;
          case "ArrowDown":
          case "ArrowUp":
            moveArrowIndex(e.key);
            e.preventDefault();
            break;
          case "Enter":
            const dropdownItems = searchContentRef.current
              .querySelector(".search-pane")
              .querySelectorAll(".dropdown-item");
            dropdownItems[arrowIndex].click();
            e.preventDefault();
            break;
          default:
          // do nothing
        }
      }
    },
    [inputRef, searchContentRef, arrowIndex, close, moveArrowIndex],
  );

  useLayoutEffect(() => {
    document.addEventListener("keydown", searchKeyboardShortcuts);
    return () => {
      document.removeEventListener("keydown", searchKeyboardShortcuts);
    };
  }, [searchKeyboardShortcuts]);

  useClickOutside(searchBarRef, close);

  return (
    <div
      className={`${inputValue.length > 0 && focus && "shadow"}`}
      ref={searchBarRef}
    >
      <form
        noValidate
        action=""
        autoComplete="off"
        role="search"
        className={`search-form d-flex align-items-center ${
          inputValue.length > 0 && focus && "open"
        }`}
      >
        <DropdownButton
          title={searchProduct ? nameOf(searchProduct) : "All products"}
          aria-label="Search in"
          role="menu"
          className="select-product d-none d-md-block"
          size="lg"
          onSelect={onProductChange}
        >
          <Dropdown.Item as="button" type="button" eventKey="">
            All products
          </Dropdown.Item>
          <Dropdown.Divider />
          {searchProducts.map(({ key, name }) => (
            <Dropdown.Item as="button" type="button" eventKey={key} key={key}>
              {name}
            </Dropdown.Item>
          ))}
        </DropdownButton>
        <Icon
          iconName={iconNames.SEARCH}
          className="fill-black ms-3 opacity-5 flex-shrink-0"
          width="22"
          height="22"
        />
        <input
          id="search-input"
          className="form-control form-control-lg border-0 ps-3"
          type="text"
          aria-label="search"
          placeholder={"Search" + context}
          value={inputValue}
          onChange={onInputChange}
          onFocus={() => setFocus(true)}
          ref={inputRef}
        />
        <ClearButton
          onClick={onClear}
          className={`${inputValue.length === 0 && "d-none"}`}
        />
        <SlashIndicator query={inputValue} />
      </form>

      <div
        className={`dropdown-menu w-100 p-0 quick-search-container ${
          inputValue.length > 0 && focus && "show"
        }`}
      >
        <div
          className="search-content quick-search-content mb-1 mt-1"
          ref={searchContentRef}
        >
          <SearchPane arrowIndex={arrowIndex} />
        </div>
      </div>
    </div>
  );
};

const SearchBar = ({ searchProduct, searchVersion, className }) => {
  // The page gives its product as its frontmatter or path names it ("PG
  // Squeeze", "pgd"); the index, by registry key ("pg_squeeze").
  const { keyFor, excluded } = useSearchProducts();
  const pageProduct = keyFor(searchProduct);
  const [currentProduct, setCurrentProduct] = useState(pageProduct);

  const { algoliaIndex } = useSiteMetadata();
  const searchClient = useSearchClient();
  const searchConfig = useMemo(() => {
    let facets = currentProduct
      ? [`product:${currentProduct}`]
      : excluded.map((key) => `product:-${key}`);
    if (searchVersion && pageProduct === currentProduct)
      facets.push("version:" + searchVersion);
    else facets.push("isLatest:true");

    return {
      hitsPerPage: 30,
      advancedSyntax: true,
      facetFilters: facets,
    };
  }, [currentProduct, pageProduct, searchVersion, excluded]);

  // use SSR provider just to trigger static rendering of search form. Speeds this up a LOT
  return (
    <div
      className={["global-search w-100 position-relative", className].join(" ")}
    >
      <InstantSearchSSRProvider initialResults={{}}>
        <InstantSearch
          searchClient={searchClient}
          indexName={algoliaIndex}
          insights={true}
          className="dropdown"
        >
          <Configure {...searchConfig} />
          <Search
            searchProduct={currentProduct}
            onSearchProductChange={setCurrentProduct}
          />
        </InstantSearch>
      </InstantSearchSSRProvider>
    </div>
  );
};

export default SearchBar;
