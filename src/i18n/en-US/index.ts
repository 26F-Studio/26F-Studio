import account from './account';

export default {
  account,
  layouts: {
    drawers: {
      LeftMainDrawer: {
        navigations: { home: 'Home', account: 'Account', cloud: 'Techmino cloud' },
      },
    },
    headers: {
      MainHeader: {
        labels: {
          toggleDarkMode: 'Toggle Dark Mode',
          account: 'Account',
        },
        navigationGroups: {
          games: {
            label: 'Games',
            items: {
              techminoGalaxy: 'Techmino Galaxy',
              techmino: 'Techmino',
              quatrack: 'Quatrack',
              more: 'More',
            },
          },
          resources: {
            label: 'Resources',
            items: {
              glossary: 'Glossary',
            },
          },
          utilities: {
            label: 'Utilities',
            items: {},
          },
          aboutUs: {
            label: 'About Us',
            items: {
              github: 'GitHub',
            },
          },
        },
      },
    },
  },
  pages: {
    HomePage: {
      labels: {},
    },
  },
};
