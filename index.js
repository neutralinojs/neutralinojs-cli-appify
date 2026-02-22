const http = require('http');
const https = require('https');
const { URL } = require('url');

module.exports = {
    command: 'appify <url>',
    getTitle, // exported for testing
    register: (command, modules) => {
        command
            .option('-t,--title [title]')
            .action(async (url, command) => {
         
                // Make app 
                let title = command.title || await getTitle(url) || 'Appify';
                let appId = title.toLowerCase().replace(/ /g, '.');
                let binaryName = title.toLowerCase().replace(/ /g, '-');
                await modules.creator.createApp(binaryName);
                modules.config.update('url', url);
                modules.config.update('applicationId', appId);
                modules.config.update('modes.window.title', title);
                modules.config.update('modes.window.enableInspector', false);
                modules.config.update('modes.window.exitProcessOnClose', true);
         
                // Bundle it
                await modules.bundler.bundleApp(true);
                console.log(`Please check the ${binaryName}/dist folder and find your desktop app.`);
            })
    }
};


function getTitle(url) {
    const TITLE_REGEX = /<title>(.*)<\/title>/im;

    let protocol;
    try {
        const parsed = new URL(url);
        if (parsed.protocol === 'https:') {
            protocol = https;
        } else if (parsed.protocol === 'http:') {
            protocol = http;
        } else {
            return Promise.reject(new Error(`Unsupported protocol: ${parsed.protocol}. Only http: and https: are supported.`));
        }
    } catch (e) {
        return Promise.reject(new Error('Invalid URL'));
    }

    return new Promise((resolve, reject) => {
        protocol.get(url, (res) => {
            let body = '', title = '';
            res.on('data', (chunk) => {
                body += chunk;
                if (!title && TITLE_REGEX.test(body)) {
                    title = body.match(TITLE_REGEX)[1];
                }
            });
            res.on('end', () => {
                resolve(title);
            });
        }).on('error', (err) => {
            reject(err);
        });
    });
}