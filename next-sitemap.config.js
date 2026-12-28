/** @type {import('next-sitemap').IConfig} */
module.exports = {
  siteUrl: 'https://kineshlohar.vercel.app/',
  generateRobotsTxt: true,
  changefreq: 'weekly',
  priority: 0.7,
  sitemapSize: 5000,
  exclude: ['/admin', '/admin/*', '/login', '/projects/tech/*'],
  additionalPaths: async () => {
    return [
      {
        loc: '/projects',
        changefreq: 'weekly',
        priority: 0.7,
        lastmod: new Date().toISOString(),
      },
    ]
  },
};