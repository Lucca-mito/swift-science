// Renders the navigator sidebar from the navigator index in the output's "index/index.json" file.
(async () => {
  // The script reads its own element before it waits for the navigator index, because `document.currentScript` is only set until then.
  const script = document.currentScript;
  // Browsers don't let pages from a "file://" URL fetch other files, so the navigator needs the output to be on a web server.
  const index = await fetch(new URL("index/index.json", script.src)).then((response) => response.ok ? response.json() : null).catch(() => null);
  if (!index) {
    return;
  }
  
  // This script is in the root of the output.
  const rootURL = new URL(".", script.src);
  // Like the page's own links, the navigator's links are relative to the page, for example "../../", so that the output works from any location or hosting path.
  const pathToRoot = script.getAttribute("src").replace(/[^/]*$/, "");
  
  // Returns the navigator index path, for example "/documentation/mykit/myclass", of a link to a page in this output.
  function indexPathForLink(href) {
    const path = new URL(href, location.href).pathname.slice(rootURL.pathname.length).replace(/[/]?(index[.]html)?$/, "");
    return "/" + decodeURIComponent(path).toLowerCase();
  }
  const currentPath = indexPathForLink(location.href);
  
  // Returns the link to a page's file, without encoding characters that are common in symbol names, like ":" or "(".
  function hrefForPath(path) {
    const components = path.split("/").filter(Boolean).map((component) => encodeURI(component).replace(/[#?]/g, encodeURIComponent));
    return pathToRoot + components.join("/") + "/index.html";
  }
  
  // Accessing storage throws when the browser or the reader disables it. Then the navigator's state only lasts for the page.
  function withStorage(body) {
    try {
      return body();
    } catch {}
  }
  
  // MARK: Navigator data
  
  const languages = index.interfaceLanguages;
  const modules = languages.swift?.length ? languages.swift : Object.values(languages).find((modules) => modules.length);
  // In rare cases there are multiple top-level roots. Prefer the one whose path matches the current page.
  const rootPath = currentPath.split("/").slice(0, 3).join("/");
  const rootModule = modules?.find(({ path }) => path?.toLowerCase() === rootPath) ?? modules?.[0];
  if (!rootModule?.path || !rootModule.children?.length) {
    return;
  }
  const technologyPath = rootModule.path.toLowerCase();
  
  // The style sheet displays a "Deprecated" or "Beta" badge after the title of the module or an item with that class.
  // If the item's parent or the module is beta, the item doesn't display its own "Beta" badge.
  const badgeClass = (item, isInBetaItem) => item.deprecated ? "deprecated-badge" : item.beta && !isInBetaItem ? "beta-badge" : null;
  
  // Each item is a list item with a link to its page, or with a heading for a group of pages.
  // An item with children holds a `<details>` element whose `<summary>` holds the link, and the script creates the item's children the first time it opens, so that large hierarchies stay fast.
  function makeRow(item, depth, isInBetaItem) {
    const isGroupMarker = item.type === "groupMarker";
    
    const title = document.createElement(isGroupMarker ? "h3" : "a");
    if (!isGroupMarker) {
      title.href = hrefForPath(item.path);
    }
    title.textContent = item.title;
    
    const row = document.createElement("li");
    const badge = badgeClass(item, isInBetaItem);
    if (badge) {
      row.classList.add(badge);
    }
    if (isGroupMarker || !item.children?.length) {
      row.append(title);
      return row;
    }
    
    const summary = document.createElement("summary");
    summary.append(title);
    const details = document.createElement("details");
    details.append(summary);
    // The item starts closed, so its first "toggle" event comes after it opens.
    details.addEventListener("toggle", () => {
      details.append(makeList(item.children, depth + 1, isInBetaItem || item.beta));
    }, { once: true });
    row.append(details);
    return row;
  }
  
  function makeList(items, depth, isInBetaItem) {
    const list = document.createElement("ul");
    list.style.setProperty("--depth", depth);
    list.append(...items.map((item) => makeRow(item, depth, isInBetaItem)));
    return list;
  }
  
  const technologyTitle = document.createElement("a");
  technologyTitle.className = "technology-title";
  technologyTitle.href = hrefForPath(technologyPath);
  technologyTitle.innerHTML = `<h2></h2>`;
  technologyTitle.firstChild.textContent = rootModule.title;
  const moduleBadge = badgeClass(rootModule, false);
  if (moduleBadge) {
    technologyTitle.classList.add(moduleBadge);
  }
  
  const list = makeList(rootModule.children, 0, rootModule.beta);
  
  // On narrow screens, the navigator has a title and a button that closes it.
  const head = document.createElement("header");
  head.innerHTML = `<h2>Documentation</h2><button type="button" aria-label="Close Documentation Navigator"></button>`;
  const closeButton = head.lastChild;
  
  // The navigator goes before the page's main content, in the container below the page's header, and the button that shows and hides the navigator goes in the header.
  const navigator = document.createElement("nav");
  navigator.id = "navigator";
  navigator.setAttribute("aria-label", "Documentation Navigator");
  navigator.append(head, technologyTitle, list);
  const container = document.querySelector("body > .full-width-container");
  const main = container.querySelector(":scope > main");
  main.before(navigator);
  // The page's default header is right before the container, after any custom header. The button goes before its title, so that it isn't part of the heading.
  const headerTitle = container.previousElementSibling.querySelector("h2");
  headerTitle.insertAdjacentHTML("beforebegin", `<button type="button" id="navigator-toggle" aria-controls="navigator" aria-label="Documentation Navigator"></button>`);
  const toggle = headerTitle.previousElementSibling;
  
  // On wide screens the navigator is visible unless the reader hides it. On narrow screens it's hidden unless the reader opens it.
  const wideScreen = matchMedia("(min-width: 1024px)");
  const collapsedStorageKey = "docc.navigator.collapsed";
  
  function updateToggle() {
    const isVisible = wideScreen.matches
      ? !document.body.classList.contains("navigator-collapsed")
      : document.body.classList.contains("navigator-open");
    toggle.setAttribute("aria-expanded", isVisible);
  }
  
  document.body.classList.toggle("navigator-collapsed", withStorage(() => localStorage.getItem(collapsedStorageKey)) === "true");
  
  // On narrow screens the navigator is a panel over the page, so the rest of the page is inert while the panel is open,
  // the panel's close button has the focus when it opens, and the button that opened it has the focus when it closes.
  function setPanelOpen(isOpen) {
    const isChanging = document.body.classList.contains("navigator-open") !== isOpen;
    document.body.classList.toggle("navigator-open", isOpen);
    for (const element of [...document.body.children, main]) {
      element.inert = isOpen && element !== container;
    }
    updateToggle();
    if (isChanging) {
      (isOpen ? closeButton : toggle).focus();
    }
  }
  
  wideScreen.addEventListener("change", () => {
    // The navigator switches between the column and the panel without a transition.
    navigator.style.transition = "none";
    setPanelOpen(false);
    // Reading a layout value applies the new styles while the transition is off.
    navigator.offsetWidth;
    navigator.style.transition = "";
  });
  
  toggle.addEventListener("click", () => {
    if (wideScreen.matches) {
      const isCollapsed = document.body.classList.toggle("navigator-collapsed");
      withStorage(() => localStorage.setItem(collapsedStorageKey, isCollapsed));
      updateToggle();
    } else {
      setPanelOpen(!document.body.classList.contains("navigator-open"));
    }
  });
  
  closeButton.addEventListener("click", () => setPanelOpen(false));
  
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && document.body.classList.contains("navigator-open")) {
      setPanelOpen(false);
    }
  });
  
  updateToggle();
})();
