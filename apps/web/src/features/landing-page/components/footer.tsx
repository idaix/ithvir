import IthvirSVGLogo from "@/components/ithvir-logo";
import { Link } from "@tanstack/react-router";

const Footer = () => {
  return (
    <footer className="px-4 pt-12 pb-32 text-center text-sm text-muted-foreground md:pb-12">
      <div className="flex items-center justify-center gap-2">
        <span>Powered by</span>
        <Link to="/">
          <IthvirSVGLogo variant="foreground" className="h-4 w-auto" />
        </Link>
      </div>
    </footer>
  );
};

export default Footer;
