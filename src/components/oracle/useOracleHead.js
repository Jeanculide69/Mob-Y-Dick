import { useEffect } from 'react'
import { setOracleTitle } from './oracleI18n'

/** Titre de l'onglet, polices de l'oracle et balise noindex (pages cachées). */
export function useOracleHead(title) {
  useEffect(() => {
    const prevTitle = document.title
    setOracleTitle(title)
    const fontId = 'tc-oracle-fonts'
    if (!document.getElementById(fontId)) {
      const link = document.createElement('link')
      link.id = fontId
      link.rel = 'stylesheet'
      link.href =
        'https://fonts.googleapis.com/css2?family=Cinzel:wght@500;600;700&family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400&display=swap'
      document.head.appendChild(link)
    }
    const robots = document.createElement('meta')
    robots.name = 'robots'
    robots.content = 'noindex, nofollow, noarchive'
    document.head.appendChild(robots)
    return () => {
      document.title = prevTitle
      robots.remove()
    }
  }, [title])
}
