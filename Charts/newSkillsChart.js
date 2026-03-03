// Charts/newSkillsChart.js

function drawNewSkillsChart(svgContainer, containerWidth, containerHeight, data, highlightAI = false) {
    clearSVG(svgContainer); // Use the global clearSVG function

    // Define AI-related skills
    const aiSkills = ['ChatGPT', 
        'Generative AI', 
        'Prompt Engineering', 
        'Prompt Patterns', 
        'Artificial Intelligence',
        "Large Language Models",
        "Artificial Intelligence (AI)",
        "Chain of Thought Prompting",
    ];

    const margin = { top: 40, right: 150, bottom: 40, left: 180 }; // Increased left margin for skill names
    const width = containerWidth - margin.left - margin.right;
    const height = containerHeight - margin.top - margin.bottom;

    const chartG = svgContainer.append("g")
        .attr("transform", `translate(${margin.left},${margin.top})`);

    // --- Add Chart Title ---
    svgContainer.append("text")
        .attr("class", "chart-title")
        .attr("x", margin.left + width / 2)
        .attr("y", margin.top / 2 - 5)
        .attr("text-anchor", "middle")
        .style("font-size", "16px")
        .style("font-weight", "bold")
        .text("Neue Skills in 2025");

    // --- Add Chart Subtitle/Caption ---
    svgContainer.append("text")
        .attr("class", "chart-subtitle")
        .attr("x", margin.left + width / 2)
        .attr("y", margin.top / 2 + 15)
        .attr("text-anchor", "middle")
        .style("font-size", "8px")
        .style("fill", "#666")
        .text("Skills nicht präsent im 2021 Dataset");

    // Sort data by proportion for consistent display
    data.sort((a, b) => b.prop_2025 - a.prop_2025);

    // --- Scales ---
    const yScale = d3.scaleBand()
        .range([0, height])
        .domain(data.map(d => d.skill))
        .padding(0.1);

    const xScale = d3.scaleLinear()
        .domain([0, d3.max(data, d => d.prop_2025)])
        .range([0, width]);

    // --- Axes ---
    chartG.append("g")
        .attr("class", "y-axis")
        .call(d3.axisLeft(yScale).tickSize(0))
        .select(".domain").remove();

    const xAxis = chartG.append("g")
        .attr("class", "x-axis")
        .attr("transform", `translate(0,${height})`)
        .call(d3.axisBottom(xScale)
            .ticks(5)
            .tickFormat(d => d + "%"));

    // Add x-axis label
    xAxis.append("text")
        .attr("class", "axis-label")
        .attr("x", width / 2)
        .attr("y", margin.bottom - 5)
        .attr("fill", "currentColor")
        .style("text-anchor", "middle")
        .style("font-size", "10px")
        .text("Anteil Kurse die Skill unterrichten");

    // Style the y-axis text based on AI skills
    chartG.selectAll(".y-axis text")
        .style("font-weight", d => {
            if (highlightAI) {
                return aiSkills.includes(d) ? "bold" : "normal";
            }
            return "normal";
        })
        .style("fill", d => {
            if (highlightAI) {
                return aiSkills.includes(d) ? "#000" : "#666";
            }
            return "#000";
        });

    // --- Bars ---
    const bars = chartG.selectAll(".bar")
        .data(data)
        .enter()
        .append("rect")
        .attr("class", "bar")
        .attr("y", d => yScale(d.skill))
        .attr("height", yScale.bandwidth())
        .attr("x", xScale(0))
        .attr("width", 0)
        .attr("fill", d => {
            if (highlightAI) {
                return aiSkills.includes(d.skill) ? "#4a90e2" : "#cccccc";
            }
            return "#4a90e2";
        })

    // --- Bar Labels ---
    chartG.selectAll(".course-count")
        .data(data)
        .enter()
        .append("text")
        .attr("class", "course-count")
        .attr("y", d => yScale(d.skill) + yScale.bandwidth() / 2)
        .attr("x", d => xScale(d.prop_2025) + 5)
        .attr("dy", "0.35em")
        .style("font-size", "10px")
        .style("fill", "#666")
        .style("opacity", 0)
        .text(d => `${d.count} Kurse`);

    // --- Transitions ---
    // Bars
    bars.transition()
        .duration(800)
        .delay((d, i) => i * 50)
        .attr("width", d => xScale(d.prop_2025));

    // Labels
    chartG.selectAll(".course-count")
        .transition()
        .duration(800)
        .delay((d, i) => i * 50 + 200)
        .style("opacity", 1);
}
