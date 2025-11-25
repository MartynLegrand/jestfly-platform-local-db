import Landing from './pages/Landing';
import Changelog from './pages/Changelog';
import About from './pages/About';
import PressKit from './pages/PressKit';
import __Layout from './Layout.jsx';


export const PAGES = {
    "Landing": Landing,
    "Changelog": Changelog,
    "About": About,
    "PressKit": PressKit,
}

export const pagesConfig = {
    mainPage: "Landing",
    Pages: PAGES,
    Layout: __Layout,
};