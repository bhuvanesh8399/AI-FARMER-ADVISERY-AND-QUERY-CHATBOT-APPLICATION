# core/qa_chain.py
import os
from pathlib import Path
from dotenv import load_dotenv

from langchain_community.vectorstores import FAISS
from langchain_community.embeddings import SentenceTransformerEmbeddings
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.runnables import RunnablePassthrough
from langchain_core.output_parsers import StrOutputParser

# Load environment variables from .env file
load_dotenv()

# --- Configuration ---
VECTOR_STORE_PATH = "vector_store/"
EMBEDDING_MODEL = "all-MiniLM-L6-v2"
LLM_MODEL = "gemini-1.5-flash"

def format_docs(docs):
    """Helper function to format documents for the prompt context."""
    return "\n\n".join(doc.page_content for doc in docs)

def create_qa_chain():
    """Creates and returns a RAG chain using the modern LCEL syntax."""
    
    # 1. Initialize Embeddings and Vector Store
    try:
        embeddings = SentenceTransformerEmbeddings(model_name=EMBEDDING_MODEL)
        
        if not Path(VECTOR_STORE_PATH).exists():
            raise FileNotFoundError(f"Vector store not found at {VECTOR_STORE_PATH}. Please run vector_store.py.")
            
        db = FAISS.load_local(
            VECTOR_STORE_PATH, 
            embeddings, 
            allow_dangerous_deserialization=True
        )
        retriever = db.as_retriever(search_type="similarity", search_kwargs={"k": 3})
        print("INFO: FAISS vector store and retriever loaded successfully.")
    except Exception as e:
        print(f"ERROR: Failed to load the vector store: {e}")
        return None

    # 2. Define the Prompt Template
    template = """
    You are a helpful agricultural assistant for farmers in Kerala, India.
    Answer the question based only on the following context.
    If you don't know the answer, just say that you don't know. Do not make up an answer.
    Provide a concise and clear answer.

    Context:
    {context}

    Question:
    {question}

    Helpful Answer:
    """
    prompt = ChatPromptTemplate.from_template(template)

    # 3. Initialize the LLM
    llm = ChatGoogleGenerativeAI(model=LLM_MODEL, temperature=0.3)

    # 4. Create the RAG Chain using LCEL
    rag_chain = (
        {"context": retriever | format_docs, "question": RunnablePassthrough()}
        | prompt
        | llm
        | StrOutputParser()
    )
    
    print("INFO: RAG QA Chain created successfully using LCEL.")
    return rag_chain

# Standalone test for debugging
if __name__ == "__main__":
    chain = create_qa_chain()
    if chain:
        question = "Which rice varieties are best for coastal Kerala?"
        print(f"\nQuerying chain with: '{question}'")
        response = chain.invoke(question)
        print("\n--- RESPONSE ---")
        print(response)