import { useParams, useNavigate } from "react-router-dom";
import DocEditor from "../components/doc-editor/DocEditor";
export default function DocumentPage() {
    const { documentId } = useParams();
    const navigate = useNavigate();

    if (!documentId) {
        navigate("/");
        return null;
    }

    return <DocEditor boardId={documentId} />;
}