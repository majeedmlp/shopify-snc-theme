"use client";

import {
  getFilterRemovalUrl,
  getSortByValue,
  isFilterInputActive,
  serializeCollectionParams,
  type AvailableFilter,
  type CollectionState,
  type ProductFilter,
} from "@shopify/hydrogen";
import {
  CollectionProvider,
  useCollection,
  useCollectionForm,
} from "@shopify/hydrogen/react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { ProductCard, type ProductCardData } from "../ProductCard";

const COLLECTION_SORT_OPTIONS = [
  { label: "Featured", value: getSortByValue("COLLECTION_DEFAULT", false) },
  { label: "Best selling", value: getSortByValue("BEST_SELLING", false) },
  { label: "Alphabetically, A-Z", value: getSortByValue("TITLE", false) },
  { label: "Alphabetically, Z-A", value: getSortByValue("TITLE", true) },
  { label: "Price, low to high", value: getSortByValue("PRICE", false) },
  { label: "Price, high to low", value: getSortByValue("PRICE", true) },
  { label: "Date, old to new", value: getSortByValue("CREATED", false) },
  { label: "Date, new to old", value: getSortByValue("CREATED", true) },
];

const SEARCH_SORT_OPTIONS = [
  { label: "Relevance", value: getSortByValue("RELEVANCE", false) },
  { label: "Price, low to high", value: getSortByValue("PRICE", false) },
  { label: "Price, high to low", value: getSortByValue("PRICE", true) },
];

export type CollectionBrowserProps = {
  mode: "collection" | "search";
  handle: string;
  term?: string;
  collectionPath: string;
  dataSearch: string;
  products: ProductCardData[];
  availableFilters: AvailableFilter[];
};

function currentSortValue(state: CollectionState): string {
  return getSortByValue(state.sortKey ?? "COLLECTION_DEFAULT", state.reverse);
}

function requestFormSubmit(
  event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
) {
  event.currentTarget.form?.requestSubmit();
}

// Adapter from a Storefront FilterValue.input to Hydrogen's serializer.
// Keep this thin — do not turn it into a custom filter mapping table.
function filterValueInputParamEntries(
  input: string,
): Array<{ name: string; value: string }> {
  let filter: ProductFilter;
  try {
    filter = JSON.parse(input) as ProductFilter;
  } catch {
    return [];
  }
  return Array.from(
    serializeCollectionParams({ filters: [filter], sortKey: undefined, reverse: false }),
    ([name, value]) => ({ name, value }),
  );
}

function FilterValueInput({
  activeFilters,
  value,
}: {
  activeFilters: ProductFilter[];
  value: AvailableFilter["values"][number];
}) {
  const entries = filterValueInputParamEntries(value.input);
  if (entries.length !== 1) return null;
  const [{ name, value: paramValue }] = entries;

  return (
    <label className="flex items-center gap-2 text-sm">
      <input
        type="checkbox"
        name={name}
        value={paramValue}
        defaultChecked={isFilterInputActive(activeFilters, value.input)}
        onChange={requestFormSubmit}
      />
      <span>
        {value.label}
        {typeof value.count === "number" ? (
          <span className="text-zinc-400"> ({value.count})</span>
        ) : null}
      </span>
    </label>
  );
}

function ActiveFilterChips({
  collectionPath,
  preservedQuery,
}: {
  collectionPath: string;
  preservedQuery: string;
}) {
  const state = useCollection();
  if (state.filters.length === 0) return null;
  const currentParams = serializeCollectionParams(state);

  return (
    <ul className="mb-4 flex flex-wrap gap-2">
      {state.filters.map((filter, index) => {
        const removal = getFilterRemovalUrl(currentParams, filter);
        let href = removal === "?" ? collectionPath : `${collectionPath}${removal}`;
        if (preservedQuery) {
          href += href.includes("?") ? `&${preservedQuery}` : `?${preservedQuery}`;
        }
        return (
          <li key={index}>
            <Link
              href={href}
              scroll={false}
              className="inline-flex items-center gap-1 rounded-full border border-zinc-300 px-3 py-1 text-xs dark:border-zinc-700"
            >
              Remove filter ✕
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function BrowserContent({
  mode,
  term,
  collectionPath,
  products,
  availableFilters,
}: CollectionBrowserProps) {
  const state = useCollection();
  const { formProps } = useCollectionForm();
  const isLoading = state.status === "loading";
  const sortOptions = mode === "search" ? SEARCH_SORT_OPTIONS : COLLECTION_SORT_OPTIONS;
  const preservedQuery = mode === "search" && term ? `q=${encodeURIComponent(term)}` : "";
  const filterKey = `${serializeCollectionParams(state).toString()}|${term ?? ""}`;

  return (
    <form {...formProps()} method="get" className="grid gap-8 md:grid-cols-[16rem_1fr]">
      {mode === "search" && term ? (
        <input type="hidden" name="q" value={term} />
      ) : null}

      <aside className="space-y-6">
        <div className="flex items-center justify-between">
          <label htmlFor="sort_by" className="text-sm font-medium">
            Sort
          </label>
          <select
            id="sort_by"
            name="sort_by"
            defaultValue={currentSortValue(state)}
            onChange={requestFormSubmit}
            className="rounded-md border border-zinc-300 bg-transparent px-2 py-1 text-sm dark:border-zinc-700"
          >
            {sortOptions.map((option) => (
              <option key={option.label} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div key={filterKey} className="space-y-4">
          {availableFilters.map((filter) => (
            <fieldset key={filter.id} className="space-y-2">
              <legend className="text-sm font-medium">{filter.label}</legend>
              {filter.values.map((value) => (
                <FilterValueInput
                  key={value.id}
                  activeFilters={state.filters}
                  value={value}
                />
              ))}
            </fieldset>
          ))}
        </div>

        <noscript>
          <button type="submit" className="rounded-md border px-3 py-1 text-sm">
            Apply
          </button>
        </noscript>
      </aside>

      <div>
        <ActiveFilterChips collectionPath={collectionPath} preservedQuery={preservedQuery} />
        {products.length === 0 ? (
          <p className="text-sm text-zinc-500">No products match your selection.</p>
        ) : (
          <ul
            className={`grid grid-cols-2 gap-4 sm:grid-cols-3 ${
              isLoading ? "opacity-50" : ""
            }`}
          >
            {products.map((product) => (
              <li key={product.id}>
                <ProductCard product={product} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </form>
  );
}

export function CollectionBrowser(props: CollectionBrowserProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const urlSearch = searchParams.toString();

  return (
    <CollectionProvider
      data={{ handle: props.handle, dataSearch: props.dataSearch }}
      urlSearch={urlSearch}
      onChange={(search) => {
        const href = `${pathname}${search}`;
        if (urlSearch) router.replace(href, { scroll: false });
        else router.push(href, { scroll: false });
        router.refresh();
      }}
    >
      <BrowserContent {...props} />
    </CollectionProvider>
  );
}
