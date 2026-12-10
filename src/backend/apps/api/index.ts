import { FS } from '@robert.tools/fs';
import { LOG } from '@robert.tools/log';

import { command } from '@robert.tools/cmd';
import { getFigmaIcons } from '../figma';

interface NpmPackage {
    name: string;
    version: string;
    date: string;
    description: string;
    links: {
        npm: string;
        repository?: string;
        homepage?: string;
    };
}

const max = 250;

const getPackages = () => {
    const url = `https://registry.npmjs.org/-/v1/search?text=%40robert.tools&size=${max}`;

    const response = command(`curl "${url}" --silent`);

    const data = JSON.parse(response) as {
        objects: { package: NpmPackage }[];
        total: number;
    };
    // TODO: check link
    return data.objects.map(({ package: pkg }) => ({
        name: pkg.name,
        version: pkg.version,
        lastUpdate: pkg.date,
        github:
            pkg.links.repository
                ?.replace('git+', '')
                .replace('willi84', 'robert-tools') ?? '',
        npm: pkg.links.npm,
        description: pkg.description,
    }));
};
const data = getPackages();

FS.writeFile('src/_data/npm.json', JSON.stringify(data));
LOG.INFO('💰 JSON file written successfully.');

getFigmaIcons();
