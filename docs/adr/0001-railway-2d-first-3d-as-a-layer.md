# The Railway is a 2D network map first, with 3D as an optional layer on top

The Railway's headline feature is a 3D model railway, but we build a server-rendered 2D network map
first and add 3D (react-three-fiber) as a layer that loads after it, only on the Railway page.
Every Stop in the 2D map is a real link, so search engines, no-JavaScript visitors, screen readers,
phones, reduced-motion users and browsers without WebGL always get a working Railway, and the 3D
code never reaches the rest of the site.

## Considered Options

- **3D only**: most impressive, but leaves crawlers and assistive tech with an empty canvas on what
  becomes the homepage, and would put a large bundle on the most-visited page with no fallback.
- **2D only**: cheapest, but drops the experience that motivated the project.

## Consequences

The 2D map and the 3D layer must read the same Line config and Timetable, so neither may hold
layout or movement logic of its own. The Railway only replaces the homepage once the 3D layer is
finished: the 2D map is the fallback, not the launch version.
