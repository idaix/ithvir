import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

type Params = {
  title: string | undefined;
  status: string | undefined;
};

const FormHeader = ({ title, status }: Params) => {
  return (
    <header className="bg-card static top-0 h-12 flex items-center justify-between px-8 border-b rounded-b-lg">
      <div className="flex items-center gap-4">
        <span className="text-slate-400 text-sm">Trips</span>
        <span className="text-slate-300 dark:text-slate-700 text-sm">/</span>
        <h2 className="text-sm font-semibold">{title}</h2>
        <Badge variant="secondary">{status}</Badge>
      </div>
      {/* <div className="flex items-center gap-3">
        <Button variant="ghost">Save Draft</Button>
        <Button>Publish</Button>
      </div> */}
    </header>
  );
};

export default FormHeader;
