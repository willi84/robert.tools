import { getElement, getElements } from '../../../_shared/select/select';

const getSearchValue = (element: HTMLInputElement): string =>
    element.value
        .trim()
        .toLowerCase()
        // sanitize xss
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');

const DOCUMENT = document as unknown as HTMLElement;
const updateProjectVisibility = (
    cards: HTMLElement[],
    query: string
): number => {
    let count = 0; // visible count
    const MARK_TMPL = '<mark>$1</mark>';

    const startTime = new Date().getTime();
    cards.forEach((card) => {
        if (!card.dataset.search) {
            // eslint-disable-next-line
            console.warn('Card is missing data-search attribute:', card);
        }
        const haystack = card.dataset.search ?? '';
        const isVisible = haystack.includes(query);

        card.classList.toggle('d-none', !isVisible);
        // card.classList.toggle('hidden', !isVisible);
        count += isVisible ? 1 : 0;
        if (isVisible) {
            const marks = getElements(card, '[data-search-mark]');
            if (marks.length > 0) {
                for (const mark of marks) {
                    const originalText = mark.textContent || '';
                    const lowerText = originalText.toLowerCase();
                    if (lowerText.includes(query) && query !== '') {
                        const regex = new RegExp(`(${query})`, 'gi');
                        mark.innerHTML = originalText.replace(regex, MARK_TMPL);
                    } else {
                        mark.innerHTML = originalText;
                    }
                }
            }
        }
    });
    const result = getElement(DOCUMENT, '[data-search-result]');
    if (result) {
        if (count > 0 && query !== '') {
            result.classList.remove('search--hidden');
            getElement(result, '[data-search-count]')!.textContent = `${count}`;
            const time = new Date().getTime() - startTime;
            getElement(result, '[data-search-time]')!.textContent = `${time}`;
        } else {
            result.classList.add('search--hidden');
        }
    }
    // console.log(`Search for "${query}" took ${new Date().getTime() - startTime} ms and found ${visibleCount} results.`);
    return count;
};

const updateEmptyState = (
    emptyState: HTMLElement,
    visibleCount: number
): void => {
    emptyState.classList.toggle('is-visible', visibleCount === 0);
};

export const setupSearch = (): void => {
    const allContexts = getElements(DOCUMENT, '[search-context]');
    if (allContexts.length === 0) {
        return;
    }
    for (const context of allContexts) {
        const root = context;
        const sections = getElements(root, '[data-category-section]');
        const input = getElement(root, '[data-search-input]');
        const emptyState = getElement(root, '[data-search-empty]');
        if (!input || !emptyState) {
            return;
        }
        // const cards = Array.from(root.querySelectorAll<HTMLElement>('[data-search-item]'));
        const cards = Array.from(
            getElements<HTMLElement>(root, '[data-search-item]')
        );
        const applySearch = (): void => {
            const attrBtn = 'data-filter-button';
            const query = getSearchValue(input as HTMLInputElement);
            const visibleCount = updateProjectVisibility(cards, query);
            updateEmptyState(emptyState, visibleCount);
            sections.forEach((section) => {
                const id = section.dataset.categorySection;
                const element = getElement(section, '[data-count]');
                const filterButton = getElement(root, `[${attrBtn}="${id}"]`);
                const num = getElements(section, 'article:not(.d-none)').length;
                const hasNoVisibleItems = num === 0;
                section.classList.toggle('d-none', hasNoVisibleItems);
                if (filterButton) {
                    const elementBtn = getElement(filterButton, '[data-count]');
                    if (elementBtn) {
                        elementBtn.textContent = `${num}`;
                    }
                    if (hasNoVisibleItems) {
                        filterButton.classList.add('inactive');
                    } else {
                        filterButton.classList.remove('inactive');
                    }
                }
                if (element) {
                    element.textContent = `${num}`;
                }
            });
        };
        input.addEventListener('input', applySearch);
        applySearch();
    }
};
