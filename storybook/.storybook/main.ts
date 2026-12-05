import { defineMain } from '@storybook/react-vite/node';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';

export default defineMain({
    framework: { name: '@storybook/react-vite', options: {} },
    stories: ['../stories/**/*.stories.tsx'],
    core: {
        disableTelemetry: true,
        disableWhatsNewNotifications: true,
        enableCrashReports: false
    },
    typescript: { reactDocgen: false },
    viteFinal: (config) => ({
        ...config,
        plugins: [...(config.plugins ?? []), react(), tailwindcss()],
        resolve: {
            ...config.resolve,
            // core-ui is linked from the parent folder, which has its own copy of React.
            dedupe: ['react', 'react-dom']
        },
        server: {
            ...config.server,
            fs: { ...config.server?.fs, allow: [...(config.server?.fs?.allow ?? []), '..'] }
        }
    })
});
