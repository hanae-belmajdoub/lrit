const target = new URL('distinctions.html', location.href);
target.search = location.search;
target.searchParams.set('scope', 'bestpaper');
location.replace(target);
