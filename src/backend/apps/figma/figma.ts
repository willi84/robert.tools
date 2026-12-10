import { FS } from '@robert.tools/fs';
import { command } from '@robert.tools/cmd';
import { LOG } from '@robert.tools/log';

const FILE_KEY = '7KLZ1SwTvaTxqttrLKnZXu';
const PAGE = 'icons_robert.tools';
const PREFIX = 'ICON_';
const OUTPUT = 'public';
const BASE = 'https://api.figma.com/v1';

const IS_DEV = process.env.NODE_ENV !== 'production';
LOG.INFO('IS_DEV:', IS_DEV);

const FIGMA_TOKEN = process.env.FIGMA_ROBERT_TOOLS;

interface FigmaNode {
    id: string;
    name: string;
    children?: FigmaNode[];
}

function quote(value: string): string {
    return "'" + value.replace(/'/g, "'\\''") + "'";
}

function request(url: string, auth = true): string {
    const header = auth ? `-H "X-Figma-Token: ${FIGMA_TOKEN}"` : '';

    const cmd = `curl -fsSL ${header} ${quote(url)}`;
    const result = command(cmd);

    if (!result) {
        throw new Error('Request failed');
    }

    return result;
}

function findIcons(node: FigmaNode): FigmaNode[] {
    return [
        ...(node.name.startsWith(PREFIX) ? [node] : []),
        ...(node.children ?? []).flatMap(findIcons),
    ];
}

/**
 * 🎯 run figma asset generation
 * @returns {void} 📤 nothing, just generates assets
 */
export const run = (): void => {
    if (!FIGMA_TOKEN) {
        LOG.FAIL('FIGMA_TOKEN missing');
        // throw new Error('FIGMA_TOKEN missing');
        return;
    }

    const file = JSON.parse(request(`${BASE}/files/${FILE_KEY}`));

    const page = file.document.children.find(
        (node: FigmaNode) => node.name === PAGE
    );

    if (!page) {
        throw new Error(`Page "${PAGE}" not found`);
    }

    const icons = findIcons(page);

    if (!icons.length) return;

    const ids = icons.map((icon) => icon.id).join(',');

    const { images } = JSON.parse(
        request(`${BASE}/images/${FILE_KEY}?ids=${ids}&format=svg`)
    );
    if (!FS.exists(OUTPUT)) {
        FS.createFolder(OUTPUT);
    }

    for (const icon of icons) {
        const url = images[icon.id];

        // get real name
        const name = icon.name
            .slice(PREFIX.length)
            .toLowerCase()
            .replace('backend_', '')
            .replace('setup_', '')
            .replace(/[^a-z0-9_-]+/g, '-');

        const fileExists = FS.exists(`${OUTPUT}/${name}.svg`);
        if (fileExists && IS_DEV) {
            LOG.OK(`File already exists: ${OUTPUT}/${name}.svg`);
            continue;
        }

        if (!url) {
            LOG.WARN(`Export missing: ${name}`);
            continue;
        }

        const svg = request(url, false);

        if (name.trim() === '') {
            LOG.WARN(`Invalid icon name for: ${icon.name}`);
            continue;
        }
        FS.writeFile(`${OUTPUT}/${name}.svg`, svg, 'replace');

        LOG.OK(`✓ ${name}.svg`);
    }
};
