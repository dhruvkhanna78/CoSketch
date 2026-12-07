import { useParams, useNavigate } from "react-router-dom";
import DocEditor from "../components/doc-editor/DocEditor";

export default function DocumentPage() {
    const { documentId } = useParams();
    const navigate = useNavigate();

    if (!documentId) {
        navigate("/");
        return null;
    }

    // Tera DocEditor 'boardId' prop leta hai, toh hum documentId ko boardId mein pass kar rahe hain
    return <DocEditor boardId={documentId} />;
}