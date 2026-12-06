import { FS } from '@robert.tools/fs';
import { LOG } from '@robert.tools/log';

import { command } from '@robert.tools/cmd';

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
    // console.log(response);
    return data.objects.map(({ package: pkg }) => ({
        name: pkg.name,
        version: pkg.version,
        lastUpdate: pkg.date,
        repository: pkg.links.repository?.replace('git+', '') ?? '',
        description: pkg.description,
    }));

    // return data.objects.map(({ package: pkg }) => ({
    //     name: pkg.name,
    //     version: pkg.version,
    //     lastUpdate: pkg.date,
    //     repository: pkg.links.repository ?? '',
    //     description: pkg.description,
    // }));
};
const data = getPackages();

FS.writeFile('src/_data/npm.json', JSON.stringify(data));
LOG.INFO('💰 JSON file written successfully.');
