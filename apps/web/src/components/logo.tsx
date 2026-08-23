import { cn } from "@/lib/utils";

interface ILogo {
  className?: string;
}

const Logo = ({ className }: ILogo) => {
  return <img src="/logo.svg" alt="Ithvir logo" className={cn(className)} />;
};

export default Logo;
